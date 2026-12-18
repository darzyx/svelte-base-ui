import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import {
  AutocompleteSeparatorDataAttributes,
  type AutocompleteRootChangeEventDetails,
} from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import AutocompleteManualUnmountHost from '../__fixtures__/AutocompleteManualUnmountHost.svelte';
import AutocompleteRootHost from '../__fixtures__/AutocompleteRootHost.svelte';
import AutocompleteSsrHost from '../__fixtures__/AutocompleteSsrHost.svelte';

function createFormDataSpy(fieldName: string) {
  return vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    return new FormData(form).get(fieldName);
  });
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

describe('<Autocomplete.Root />', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  it('exposes the orientation attribute rendered by Separator', () => {
    render(AutocompleteRootHost, { scenario: 'separator' });

    const separator = screen.getByRole('presentation');
    expect(separator).toHaveAttribute(AutocompleteSeparatorDataAttributes.orientation, 'vertical');
  });

  describe('manual unmount lifecycle', () => {
    it('automatically unmounts with an actions ref and completes closing once', async () => {
      const user = userEvent.setup();
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      render(AutocompleteManualUnmountHost, {
        onOpenChangeComplete,
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      expect(onOpenChangeComplete).not.toHaveBeenCalled();
      await user.click(screen.getByRole('combobox'));
      await screen.findByRole('listbox');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      // Calling the action after the automatic unmount must not repeat the completion.
      actions!.unmount();
      await tick();
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('keeps the popup mounted until the unmount action completes closing', async () => {
      const user = userEvent.setup();
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      const { rerender } = render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      actions!.unmount();
      await tick();
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      await rerender({
        open: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });
      await screen.findByRole('listbox');
      await rerender({
        open: false,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
    });

    it('clears the opt-out when a controlled reopen interrupts a pending unmount', async () => {
      const user = userEvent.setup();
      const onOpenChangeComplete = vi.fn();
      const onOpenChange = (open: boolean, details: { preventUnmountOnClose: () => void }) => {
        if (!open) {
          details.preventUnmountOnClose();
        }
      };
      const { rerender } = render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange,
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      await rerender({ open: true, onOpenChangeComplete, onOpenChange });
      await rerender({ open: false, onOpenChangeComplete, onOpenChange });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('ignores an opt-out on a canceled close', async () => {
      const user = userEvent.setup();
      let cancel = true;
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!open && cancel) {
            details.preventUnmountOnClose();
            details.cancel();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.queryByRole('listbox')).not.toBe(null);
      cancel = false;
      await user.click(screen.getByRole('option'));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('keeps the opt-out when a controlled close is applied in a deferred update', async () => {
      const user = userEvent.setup();
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        deferredClose: true,
        preventUnmountOnClose: true,
        onOpenChangeComplete,
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      await user.click(screen.getByRole('option'));
      await waitFor(() =>
        expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false'),
      );
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

      actions!.unmount();
      await tick();
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('closes through the `close` action so `onOpenChange` can opt out', async () => {
      let actions: { close: () => void; unmount: () => void } | undefined;
      const reasons: string[] = [];
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          reasons.push(details.reason);
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      actions!.close();
      await tick();
      expect(reasons).toEqual([REASONS.imperativeAction]);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).not.toBe(null);

      actions!.unmount();
      await tick();
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('ignores `unmount` while the popup is open', async () => {
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChangeComplete,
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });
      const popup = screen.getByRole('listbox');

      actions!.unmount();
      await tick();

      expect(screen.getByRole('listbox')).toBe(popup);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    });

    it('unmounts when `close` and `unmount` are called in one batch', async () => {
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      actions!.close();
      actions!.unmount();
      await tick();

      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('still unmounts on a later close after `unmount` was called while open', async () => {
      const user = userEvent.setup();
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChangeComplete,
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      // A stale exit-animation callback can call `unmount()` after a quick reopen.
      actions!.unmount();
      await tick();
      expect(screen.queryByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
    });

    it('still unmounts on a later close after `unmount` and a reopen in one batch', async () => {
      const user = userEvent.setup();
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      let optOut = true;
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        reopenOnFirstComplete: true,
        onOpenChange: (nextOpen: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!nextOpen && optOut) {
            details.preventUnmountOnClose();
          }
        },
        onOpenChangeComplete,
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      actions!.close();
      await tick();
      expect(screen.queryByRole('listbox')).not.toBe(null);

      actions!.unmount();
      await tick();
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      optOut = false;
      await user.click(screen.getByRole('option'));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
    });

    it('does not call `onOpenChange` when the `close` action is called while closed', async () => {
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChange = vi.fn();
      render(AutocompleteManualUnmountHost, {
        onOpenChange,
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      actions!.close();
      await tick();
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    });

    it('completes closing once when `unmount` is called twice in one batch', async () => {
      const user = userEvent.setup();
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();
      render(AutocompleteManualUnmountHost, {
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: AutocompleteRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onActions: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);

      actions!.unmount();
      actions!.unmount();
      await tick();
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });
  });

  describe('keyboard interactions', () => {
    it('closes popup on Tab after selecting with Enter and typing again', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'keyboard-tab' });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.click(input);
      await user.type(input, 'al');

      const firstOption = await screen.findByRole('option', { name: 'alpha' });
      expect(firstOption).toHaveAttribute('data-highlighted');

      await user.keyboard('{Enter}');
      expect(input.value).toBe('alpha');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.clear(input);
      await user.type(input, 'a');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      await user.tab();

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
    });
  });

  describe('input inside popup composition', () => {
    it('commits a keyboard selection, restores trigger focus, and preserves it on reopen', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'input-inside-popup',
        autoHighlight: true,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const input = await screen.findByTestId('input');
      await waitFor(() => expect(input).toHaveFocus());
      await user.type(input, 'al');

      const alpha = screen.getByRole('option', { name: 'alpha' });
      await waitFor(() => expect(alpha).toHaveAttribute('data-highlighted'));
      await user.keyboard('{Enter}');

      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveTextContent('alpha');

      await user.click(trigger);

      expect(await screen.findByTestId('input')).toHaveValue('alpha');
      expect(await screen.findByRole('option', { name: 'alpha' })).not.toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    });

    it('preserves the typed value when the popup is dismissed with Escape', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(AutocompleteRootHost, {
        scenario: 'input-inside-popup',
        onValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      const input = await screen.findByTestId('input');
      await waitFor(() => expect(input).toHaveFocus());
      await user.type(input, 'al');
      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveTextContent('al');
      expect(onValueChange.mock.lastCall?.[0]).toBe('al');

      await user.click(trigger);

      expect(await screen.findByTestId('input')).toHaveValue('al');
      expect(await screen.findByRole('option', { name: 'alpha' })).not.toBe(null);
      expect(await screen.findByRole('option', { name: 'alpine' })).not.toBe(null);
      await waitFor(() => expect(screen.queryByRole('option', { name: 'beta' })).toBe(null));

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    });
  });

  it('applies hidden-input autofill to the popup input value', async () => {
    const onValueChange = vi.fn();
    render(AutocompleteRootHost, { scenario: 'popup-autofill', onValueChange });

    const hidden = screen.getByRole<HTMLInputElement>('textbox', { hidden: true });
    expect(hidden).toHaveAttribute('name', 'search');

    await fireEvent.change(hidden, { target: { value: 'beta' } });
    await flushMicrotasks();

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe('beta');
    expect(onValueChange.mock.calls[0]?.[1].reason).toBe('none');
    expect(screen.getByRole('combobox')).toHaveTextContent('beta');
  });

  it('ignores hidden-input autofill when the visible input owns the form value', async () => {
    const onValueChange = vi.fn();
    render(AutocompleteRootHost, {
      scenario: 'field-autofill',
      fieldName: 'addressLine1',
      defaultValue: '',
      onValueChange,
    });

    const input = screen.getByTestId<HTMLInputElement>('input');
    expect(input).toHaveAttribute('name', 'addressLine1');

    await fireEvent.input(input, { target: { value: '1 Test St' } });
    expect(input).toHaveValue('1 Test St');

    const hidden = screen.getByRole<HTMLInputElement>('textbox', { hidden: true });
    expect(hidden).not.toHaveAttribute('name');
    await fireEvent.change(hidden, { target: { value: 'Apt 4B' } });
    await flushMicrotasks();

    expect(input).toHaveValue('1 Test St');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      '1 Test St',
      expect.objectContaining({ reason: 'input-change' }),
    );
  });

  it('ignores hidden-input autofill when readOnly', async () => {
    const onValueChange = vi.fn();
    render(AutocompleteRootHost, {
      scenario: 'field-autofill',
      defaultValue: '',
      readOnly: true,
      onValueChange,
    });

    const hidden = screen.getByRole<HTMLInputElement>('textbox', { hidden: true });
    await fireEvent.change(hidden, { target: { value: 'beta' } });
    await flushMicrotasks();

    const input = screen.getByTestId<HTMLInputElement>('input');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('opens the list with the arrow keys but does not commit on item press when readOnly', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(AutocompleteRootHost, {
      scenario: 'static-basic',
      defaultValue: '',
      readOnly: true,
      onValueChange,
    });

    const input = screen.getByTestId<HTMLInputElement>('input');
    await user.click(input);
    await user.keyboard('{ArrowDown}');

    expect(await screen.findByRole('listbox')).toHaveAttribute('aria-readonly', 'true');

    await user.click(await screen.findByRole('option', { name: 'beta' }));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('does not fill the input with the highlighted item when readOnly', async () => {
    const user = userEvent.setup();
    render(AutocompleteRootHost, {
      scenario: 'static-basic',
      defaultValue: '',
      readOnly: true,
      mode: 'both',
    });

    const input = screen.getByTestId<HTMLInputElement>('input');
    input.focus();
    await tick();

    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'alpha' })).toHaveAttribute('data-highlighted');
    });
    expect(input).toHaveValue('');
  });

  it('drops a pending inline completion when readOnly is turned on', async () => {
    const user = userEvent.setup();
    const { rerender } = render(AutocompleteRootHost, {
      scenario: 'static-basic',
      defaultValue: '',
      mode: 'both',
      readOnly: false,
    });

    const input = screen.getByTestId<HTMLInputElement>('input');
    await user.click(input);
    await user.keyboard('a');
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveValue('alpha');

    await rerender({
      scenario: 'static-basic',
      defaultValue: '',
      mode: 'both',
      readOnly: true,
    });
    expect(input).toHaveValue('a');

    // The suppressed completion must not come back when editing is restored.
    await rerender({
      scenario: 'static-basic',
      defaultValue: '',
      mode: 'both',
      readOnly: false,
    });
    expect(input).toHaveValue('a');
  });

  it('exposes aria-autocomplete="none" when readOnly', () => {
    render(AutocompleteRootHost, {
      scenario: 'readonly-input-only',
      readOnly: true,
      mode: 'both',
    });

    expect(screen.getByTestId('input')).toHaveAttribute('aria-autocomplete', 'none');
  });

  it('ignores hidden-input autofill when disabled', async () => {
    const onValueChange = vi.fn();
    render(AutocompleteRootHost, {
      scenario: 'field-autofill',
      defaultValue: '',
      disabled: true,
      onValueChange,
    });

    const hidden = screen.getByRole<HTMLInputElement>('textbox', { hidden: true });
    await fireEvent.change(hidden, { target: { value: 'beta' } });
    await flushMicrotasks();

    const input = screen.getByTestId<HTMLInputElement>('input');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('should pass autoComplete to the visible input', () => {
    render(AutocompleteRootHost, {
      scenario: 'autocomplete-attr',
      name: 'search',
      autocompleteAttr: 'on',
    });

    const input = screen.getByRole('combobox');
    const hiddenInput = screen.getByRole('textbox', { hidden: true });

    expect(input).toHaveAttribute('name', 'search');
    expect(input).toHaveAttribute('autocomplete', 'on');
    expect(hiddenInput).not.toHaveAttribute('name');
    expect(hiddenInput).toHaveAttribute('id');
    expect(hiddenInput).not.toHaveAttribute('autocomplete');
  });

  it('does not expose data-placeholder on Trigger or InputGroup', async () => {
    const user = userEvent.setup();
    render(AutocompleteRootHost, { scenario: 'placeholder-attrs' });

    const group = screen.getByTestId('group');
    const input = screen.getByTestId('input');
    const trigger = screen.getByTestId('trigger');

    expect(group).not.toHaveAttribute('data-placeholder');
    expect(trigger).not.toHaveAttribute('data-placeholder');

    await user.type(input, 'al');

    expect(group).not.toHaveAttribute('data-placeholder');
    expect(trigger).not.toHaveAttribute('data-placeholder');
  });

  describe('prop: onItemHighlighted', () => {
    it('passes native mouse and pointer events for pointer highlights', async () => {
      const onItemHighlighted = vi.fn();
      render(AutocompleteRootHost, {
        scenario: 'static-basic',
        open: true,
        staticItems: [{ value: 'apple', label: 'Apple' }],
        onItemHighlighted,
      });

      const option = screen.getByRole('option', { name: 'Apple' });
      const hoverEvent = new MouseEvent('mousemove', { bubbles: true });
      fireEvent(option, hoverEvent);
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(
          'apple',
          expect.objectContaining({ reason: 'pointer', event: hoverEvent }),
        );
      });
      expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(hoverEvent);

      const leaveEvent = new PointerEvent('pointerout', {
        bubbles: true,
        pointerType: 'mouse',
      });
      fireEvent(option, leaveEvent);
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(
          undefined,
          expect.objectContaining({ reason: 'pointer', event: leaveEvent }),
        );
      });
      expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(leaveEvent);
    });
  });

  describe('prop: autoHighlight', () => {
    it('calls onItemHighlighted when the popup auto highlights on open', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();

      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['alpha', 'alpine', 'beta'],
        autoHighlight: true,
        onItemHighlighted,
      });

      const input = screen.getByTestId<HTMLInputElement>('input');
      await user.type(input, 'a');

      const firstOption = await screen.findByRole('option', { name: 'alpha' });
      expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);

      const [value, eventDetails] = onItemHighlighted.mock.lastCall ?? [];
      expect(value).toBe('alpha');
      expect(eventDetails.reason).toBe('none');

      await waitFor(() => {
        expect(firstOption).toHaveAttribute('data-highlighted');
      });
    });

    it('highlights the first item when typing and keeps it during filtering', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'static-basic',
        autoHighlight: true,
        staticItems: ['new york', 'new york city', 'newcastle'],
      });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.type(input, 'new');

      const newYorkOption = screen.getByRole('option', { name: 'new york' });
      expect(newYorkOption).toHaveAttribute('data-highlighted');
      expect(input.getAttribute('aria-activedescendant')).toBe(newYorkOption.id);

      // Trailing space should not clear highlight if matches remain
      await user.type(input, ' ');

      expect(newYorkOption).toHaveAttribute('data-highlighted');
      expect(input.getAttribute('aria-activedescendant')).toBe(newYorkOption.id);
    });

    it('does not highlight on open via click or when pressing arrow keys initially', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['apple', 'banana'],
        autoHighlight: true,
        openOnInputClick: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await fireEvent.click(input);

      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('{Escape}');
      await user.click(input);

      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant');
      });
    });

    it('highlights the first item when opening via ArrowDown', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['alpha', 'beta', 'gamma'],
        autoHighlight: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.click(input);
      await user.keyboard('{ArrowDown}');

      const firstOption = await screen.findByRole('option', { name: 'alpha' });
      expect(firstOption).toHaveAttribute('data-highlighted');
      expect(input.getAttribute('aria-activedescendant')).toBe(firstOption.id);
    });

    it('links aria-activedescendant to the highlighted item after filtering', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['feature', 'fix'],
        autoHighlight: true,
      });

      const input = screen.getByRole('combobox');
      await user.click(input);

      // Type 'f' — both items remain, first should be highlighted
      await user.type(input, 'f');
      const firstOption = screen.getByRole('option', { name: 'feature' });
      expect(firstOption).toHaveAttribute('data-highlighted');
      expect(input.getAttribute('aria-activedescendant')).toBe(firstOption.id);

      // Type 'i' — filters to "fix" and highlight should follow, with ids stable
      await user.type(input, 'i');
      const fixOption = screen.getByRole('option', { name: 'fix' });
      expect(fixOption).toHaveAttribute('data-highlighted');
      expect(input.getAttribute('aria-activedescendant')).toBe(fixOption.id);
    });

    it('does not highlight first/last item when pressing ArrowDown/ArrowUp initially', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['alpha', 'beta', 'gamma'],
      });

      const input = screen.getByTestId<HTMLInputElement>('input');

      await user.click(input);
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant');
      });
    });

    it('retains highlight when clearing the query with autoHighlight enabled', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['apple', 'banana', 'cherry'],
        autoHighlight: true,
        openOnInputClick: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.click(input);
      await user.type(input, 'ban');

      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      expect(input).toHaveAttribute('aria-activedescendant');

      const highlightedBefore = input.getAttribute('aria-activedescendant');
      expect(highlightedBefore).not.toBe(null);

      await user.clear(input);

      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      expect(input.getAttribute('aria-activedescendant')).toBe(highlightedBefore);
    });

    it('highlights the first item immediately when behavior is "always"', async () => {
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['alpha', 'beta', 'gamma'],
        autoHighlight: 'always',
        defaultOpen: true,
      });
      await flushMicrotasks();

      const input = screen.getByRole<HTMLInputElement>('combobox');
      const firstOption = screen.getByRole('option', { name: 'alpha' });

      expect(input).toHaveAttribute('aria-activedescendant', firstOption.id);
      expect(firstOption).toHaveAttribute('data-highlighted');
    });

    it('keeps the latest pointer highlight on outside blur when behavior is "always"', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'inline-with-outside',
        items: ['apple', 'banana', 'cherry'],
        autoHighlight: 'always',
        keepHighlight: true,
      });

      const input = screen.getByTestId<HTMLInputElement>('input');
      const banana = screen.getByRole('option', { name: 'banana' });

      input.focus();
      await tick();

      await user.hover(banana);

      await waitFor(() => {
        expect(banana).toHaveAttribute('data-highlighted');
      });
      expect(input).toHaveAttribute('aria-activedescendant', banana.id);

      const outside = screen.getByTestId('outside');
      await fireEvent.pointerDown(outside);
      await fireEvent.blur(input, { relatedTarget: outside });
      await fireEvent.focus(outside);
      await flushMicrotasks();

      expect(banana).toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute('aria-activedescendant', banana.id);

      expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute('data-highlighted');
    });

    describe('asynchronous items', () => {
      it('highlights a candidate arriving after typing', async () => {
        const user = userEvent.setup();
        const { rerender } = render(AutocompleteRootHost, {
          scenario: 'async-popup',
          items: [],
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await rerender({ scenario: 'async-popup', items: ['32', '320'] });
        await flushMicrotasks();

        const option = screen.getByRole('option', { name: '32' });
        expect(option).toHaveAttribute('data-highlighted');
        expect(input).toHaveAttribute('aria-activedescendant', option.id);

        await user.keyboard('{Enter}');
        expect(input).toHaveValue('32');
      });

      it('highlights asynchronous results while an inline input stays focused', async () => {
        const user = userEvent.setup();
        const { rerender } = render(AutocompleteRootHost, {
          scenario: 'async-inline',
          items: [],
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await rerender({ scenario: 'async-inline', items: ['32'] });
        await flushMicrotasks();

        const option = screen.getByRole('option');
        expect(option).toHaveAttribute('data-highlighted');
        expect(input).toHaveAttribute('aria-activedescendant', option.id);
      });

      it('handles asynchronous results after an inline input blurs with autoHighlight=true', async () => {
        const user = userEvent.setup();
        const { rerender } = render(AutocompleteRootHost, {
          scenario: 'async-inline-blur',
          autoHighlight: true,
          items: [],
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await user.click(screen.getByRole('button', { name: 'Blur target' }));
        await rerender({
          scenario: 'async-inline-blur',
          autoHighlight: true,
          items: ['32'],
        });
        await flushMicrotasks();

        const option = screen.getByRole('option');
        expect(option.hasAttribute('data-highlighted')).toBe(false);
        expect(input.getAttribute('aria-activedescendant')).toBe(null);
      });

      it('handles asynchronous results after an inline input blurs with autoHighlight=always', async () => {
        const user = userEvent.setup();
        const { rerender } = render(AutocompleteRootHost, {
          scenario: 'async-inline-blur',
          autoHighlight: 'always',
          items: [],
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await user.click(screen.getByRole('button', { name: 'Blur target' }));
        await rerender({
          scenario: 'async-inline-blur',
          autoHighlight: 'always',
          items: ['32'],
        });
        await flushMicrotasks();

        const option = screen.getByRole('option');
        expect(option.hasAttribute('data-highlighted')).toBe(true);
        expect(input.getAttribute('aria-activedescendant')).toBe(option.id);
      });

      it('discards the request when the clear button clears the query', async () => {
        const user = userEvent.setup();
        const { rerender } = render(AutocompleteRootHost, {
          scenario: 'async-popup',
          items: [],
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await user.click(screen.getByTestId('clear'));
        await rerender({ scenario: 'async-popup', items: ['32'] });
        await flushMicrotasks();

        expect(input).toHaveValue('');
        expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      it.each([false, true])(
        'discards the request when closing with keepMounted=%s',
        async (keepMounted) => {
          const user = userEvent.setup();
          const { rerender } = render(AutocompleteRootHost, {
            scenario: 'async-popup',
            keepMounted,
            items: [],
          });
          const input = screen.getByRole('combobox');
          await user.type(input, '32');
          await user.keyboard('{Escape}');
          await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
          await user.click(screen.getByTestId('trigger'));
          await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
          await rerender({ scenario: 'async-popup', keepMounted, items: ['32'] });
          await flushMicrotasks();

          expect(input).toHaveValue('32');
          expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
          expect(input).not.toHaveAttribute('aria-activedescendant');
        },
      );

      it('discards the request when a controlled popup closes', async () => {
        const user = userEvent.setup();
        const { rerender } = render(AutocompleteRootHost, {
          scenario: 'async-popup',
          open: true,
          items: [],
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await rerender({ scenario: 'async-popup', open: false, items: [] });
        await rerender({ scenario: 'async-popup', open: true, items: [] });
        await rerender({ scenario: 'async-popup', open: true, items: ['32'] });
        await flushMicrotasks();

        expect(input).toHaveValue('32');
        expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });
    });
  });

  describe('prop: keepHighlight', () => {
    it('keeps the current highlight when the pointer leaves the list', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['apple', 'banana'],
        autoHighlight: true,
        keepHighlight: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await user.type(input, 'ap');

      const apple = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

      await user.hover(apple);

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      await fireEvent.pointerLeave(apple, { pointerType: 'mouse', relatedTarget: outside });

      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));
      outside.remove();
    });

    it('clears the highlight when the pointer leaves the list without keepHighlight', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['apple', 'banana'],
        autoHighlight: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await user.type(input, 'ap');

      const apple = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

      await user.hover(apple);

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      await fireEvent.pointerLeave(apple, { pointerType: 'mouse', relatedTarget: outside });

      await waitFor(() => expect(apple).not.toHaveAttribute('data-highlighted'));
      outside.remove();
    });

    it('continues keyboard navigation from the kept highlight after pointer leave', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        items: ['apple', 'banana', 'carrot'],
        autoHighlight: true,
        keepHighlight: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await user.type(input, 'a');

      const apple = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

      await user.hover(apple);

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      await fireEvent.pointerLeave(apple, { pointerType: 'mouse', relatedTarget: outside });

      await user.keyboard('{ArrowDown}');

      const banana = screen.getByRole('option', { name: 'banana' });
      await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
      outside.remove();
    });
  });

  describe('prop: mode', () => {
    it.each(['list', 'both'] as const)(
      'mode="%s": uses the locale when applying the default filter',
      async (mode) => {
        const user = userEvent.setup();
        render(AutocompleteRootHost, {
          scenario: 'items-basic',
          mode,
          items: ['Isparta', 'İzmir'],
          locale: 'tr',
        });

        const input = screen.getByRole<HTMLInputElement>('combobox');
        await user.type(input, 'i');

        expect(screen.queryByRole('option', { name: 'Isparta' })).toBe(null);
        expect(screen.getByRole('option', { name: 'İzmir' })).not.toBe(null);
      },
    );

    it('mode="list" (default): no inline overlay, consumer handles filtering', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        mode: 'list',
        items: ['apple', 'banana', 'cherry'],
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.click(input);
      await user.type(input, 'a');

      expect(screen.getAllByRole('option')).toHaveLength(2);

      await user.keyboard('{ArrowDown}');

      expect(input.value).toBe('a');
      expect(screen.getAllByRole('option')).toHaveLength(2);
    });

    it('mode="both": inline overlay + autocomplete handles filtering', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        mode: 'both',
        items: ['apple', 'banana', 'cherry'],
      });

      const input = screen.getByTestId<HTMLInputElement>('input');

      await user.click(input);
      await user.type(input, 'a');

      expect(screen.getAllByRole('option')).toHaveLength(2);

      await user.keyboard('{ArrowDown}');

      expect(input.value).toBe('apple');
      expect(screen.getAllByRole('option')).toHaveLength(2);
    });

    it('mode="both": hovering items should not change the inline overlay (preserve temporary value)', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        mode: 'both',
        items: ['alpha', 'alpine', 'beta'],
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await user.type(input, 'al');

      await user.keyboard('{ArrowDown}');
      expect(input.value).toBe('alpha');

      await user.hover(screen.getByRole('option', { name: 'alpine' }));
      expect(input.value).toBe('alpha');
    });

    it('mode="both": external controlled updates replace the temporary inline value', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'mode-controlled-external' });
      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.type(input, 'a');
      await user.keyboard('{ArrowDown}');
      expect(input.value).toBe('apple');

      await fireEvent.click(screen.getByText('update value'));
      expect(input.value).toBe('ba');
    });

    it('mode="inline": static items with inline overlay', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'static-basic',
        mode: 'inline',
        openOnInputClick: true,
        staticItems: ['apple', 'banana', 'cherry'],
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.click(input);

      await waitFor(() => {
        expect(screen.getAllByRole('option')).toHaveLength(3);
      });

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(input.value).toBe('apple');
      });

      await user.type(input, 'b');

      expect(input.value).toBe('appleb');
      expect(screen.getAllByRole('option')).toHaveLength(3);
    });

    it('mode="none": static items without inline overlay', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'static-basic',
        mode: 'none',
        openOnInputClick: true,
        staticItems: ['apple', 'banana', 'cherry'],
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.click(input);
      await user.keyboard('{ArrowDown}');

      expect(input.value).toBe('');
      expect(screen.getAllByRole('option')).toHaveLength(3);

      await user.type(input, 'x');
      await user.keyboard('{ArrowDown}');

      expect(input.value).toBe('x');
      expect(screen.getAllByRole('option')).toHaveLength(3);
    });
  });

  describe('prop: filter', () => {
    it('mode="both": keeps filtering against the typed query during inline completion', async () => {
      const user = userEvent.setup();
      const items = ['apple', 'banana'];
      const filter = vi.fn((item: string, query: string) => item.includes(query));
      const { rerender } = render(AutocompleteRootHost, {
        scenario: 'items-basic',
        mode: 'both',
        items,
        filter,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'a');
      await user.keyboard('{ArrowDown}');

      expect(input).toHaveValue('apple');

      filter.mockClear();
      await rerender({
        scenario: 'items-basic',
        mode: 'both',
        items: [...items, 'apricot'],
        filter,
      });

      expect(filter).toHaveBeenCalled();
      expect(filter.mock.calls.every(([, query]) => query === 'a')).toBe(true);
    });

    it('mode="inline": does not call a custom filter', async () => {
      const user = userEvent.setup();
      const filter = vi.fn(() => false);
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        mode: 'inline',
        items: ['apple', 'banana'],
        filter,
      });

      await user.type(screen.getByRole('combobox'), 'a');

      expect(screen.getAllByRole('option')).toHaveLength(2);
      expect(filter).not.toHaveBeenCalled();
    });

    it.each(['list', 'both'] as const)(
      'mode="%s": uses a custom filter instead of the locale-aware default',
      async (mode) => {
        const user = userEvent.setup();
        const items = ['Isparta', 'İzmir'];
        const filter = (item: string, query: string) => item[0] === query.toUpperCase();

        render(AutocompleteRootHost, {
          scenario: 'items-basic',
          mode,
          items,
          locale: 'tr',
          filter,
        });

        const input = screen.getByRole<HTMLInputElement>('combobox');
        await user.type(input, 'i');

        expect(screen.getByRole('option', { name: 'Isparta' })).not.toBe(null);
        expect(screen.queryByRole('option', { name: 'İzmir' })).toBe(null);
      },
    );

    it.each(['list', 'both'] as const)(
      'mode="%s": does not apply default filtering when filter is null',
      async (mode) => {
        const user = userEvent.setup();
        interface Movie {
          id: string;
          title: string;
          year: number;
        }

        const asyncResults: Movie[] = [
          { id: '1', title: 'Pulp Fiction', year: 1994 },
          { id: '2', title: 'The Godfather', year: 1972 },
          { id: '3', title: 'The Dark Knight', year: 2008 },
        ];

        render(AutocompleteRootHost, {
          scenario: 'items-basic',
          mode,
          items: asyncResults,
          filter: null,
          itemToStringValue: (movie: Movie) => movie.title,
        });

        const input = screen.getByTestId<HTMLInputElement>('input');
        await user.type(input, '1994');

        await waitFor(() => {
          expect(screen.getAllByRole('option')).toHaveLength(3);
        });
        expect(screen.getByRole('option', { name: 'Pulp Fiction' })).not.toBe(null);
        expect(screen.getByRole('option', { name: 'The Godfather' })).not.toBe(null);
        expect(screen.getByRole('option', { name: 'The Dark Knight' })).not.toBe(null);
      },
    );
  });

  describe('prop: value', () => {
    it('treats a controlled null value as an empty query', () => {
      render(AutocompleteRootHost, {
        scenario: 'items-basic',
        mode: 'both',
        value: null,
        items: ['apple'],
        defaultOpen: true,
      });

      expect(screen.getByRole('combobox')).toHaveValue('');
      expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
    });
  });

  describe('prop: submitOnItemClick', () => {
    it('prevents submit on Enter when an item is highlighted by default (false)', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'submit-form-field',
        fieldName: 'search',
        items: ['apple', 'banana'],
        autoHighlight: true,
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.type(input, 'a');
      await user.keyboard('{Enter}');

      expect(handleSubmit).not.toHaveBeenCalled();
    });

    it('when true, clicking with pointer submits the owning form', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('q');

      render(AutocompleteRootHost, {
        scenario: 'submit-form-field',
        fieldName: 'q',
        items: ['alpha', 'alpine'],
        submitOnItemClick: true,
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'al');

      const alphaButton = screen.getByRole('option', { name: 'alpha' });
      await user.click(alphaButton);

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });

    it('uses the combobox input form when another unscoped control owns the validation ref', async () => {
      const user = userEvent.setup();
      const handleSubmit = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
      });

      render(AutocompleteRootHost, {
        scenario: 'submit-unscoped-switch',
        onSubmit: handleSubmit,
      });

      await user.type(screen.getByRole('combobox'), 'a');
      await user.click(screen.getByRole('option', { name: 'alpha' }));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    it('when true, pressing Enter in the Input submits the owning form when an item is highlighted', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('q');

      render(AutocompleteRootHost, {
        scenario: 'submit-form-field',
        fieldName: 'q',
        items: ['alpha', 'alpine'],
        submitOnItemClick: true,
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'al');
      await user.keyboard('{ArrowDown}');

      const alphaButton = screen.getByRole('option', { name: 'alpha' });
      expect(alphaButton).toHaveAttribute('data-highlighted');

      await user.keyboard('{Enter}');

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });

    it('focusing the listbox should keep the input focused and maintain functionality', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('q');

      render(AutocompleteRootHost, {
        scenario: 'submit-form-field',
        fieldName: 'q',
        items: ['alpha', 'alpine'],
        submitOnItemClick: true,
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'al');
      await user.keyboard('{ArrowDown}');

      const listbox = screen.getByRole('listbox');
      const alphaOption = screen.getByRole('option', { name: 'alpha' });
      await waitFor(() => {
        expect(alphaOption).toHaveAttribute('data-highlighted');
      });

      listbox.focus();
      await tick();
      expect(input).toHaveFocus();

      await user.keyboard('{Enter}');

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });
  });

  describe('Form', () => {
    it('submits the typed input value when wrapped in Field.Root', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'form-field-input-only',
        fieldName: 'search',
        onSubmit: handleSubmit,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'hello world');
      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('hello world');
    });

    it('submits the typed input value when name is provided on Autocomplete.Root', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('query');

      render(AutocompleteRootHost, {
        scenario: 'form-static-items',
        fieldName: 'query',
        staticItems: ['base-ui'],
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'base ui');

      expect(input.getAttribute('name'), 'input should have name attribute').toBe('query');
      expect(input.value, 'input should have typed value').toBe('base ui');

      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('base ui');
    });

    it('submits the popup input value through native FormData when rendering a field-aware input', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'form-field-popup-input',
        onSubmit: handleSubmit,
      });

      await user.click(screen.getByRole('combobox'));
      const input = await screen.findByTestId('input');
      expect(input).not.toHaveAttribute('name');

      await user.click(screen.getByRole('option', { name: 'alpha' }));

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toHaveTextContent('alpha');
      });

      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });

    it('submits the inline input value through native FormData', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'form-field-inline',
        onSubmit: handleSubmit,
      });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('name', 'search');

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).not.toHaveAttribute('name');

      await user.type(input, 'alp');
      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alp');
    });

    it('server-renders only the inline input name for native FormData', async () => {
      const result = await renderAndHydrate({
        component: AutocompleteSsrHost,
        props: { scenario: 'inline' },
      });
      try {
        const ssrDiv = document.createElement('div');
        ssrDiv.innerHTML = result.ssrHtml;
        const namedInputs = Array.from(ssrDiv.querySelectorAll('input')).filter(
          (element) => element.getAttribute('name') === 'search',
        );
        expect(namedInputs).toHaveLength(1);
        expect(ssrDiv.querySelector('[data-testid="input"]')).toHaveAttribute('name', 'search');
      } finally {
        result.cleanup();
      }
    }, 30000);

    it('server-renders only the outside-popup input name for native FormData', async () => {
      const result = await renderAndHydrate({
        component: AutocompleteSsrHost,
        props: { scenario: 'outside-input-group' },
      });
      try {
        const ssrDiv = document.createElement('div');
        ssrDiv.innerHTML = result.ssrHtml;
        const namedInputs = Array.from(ssrDiv.querySelectorAll('input')).filter(
          (element) => element.getAttribute('name') === 'search',
        );
        expect(namedInputs).toHaveLength(1);
        expect(ssrDiv.querySelector('[data-testid="input"]')).toHaveAttribute('name', 'search');
      } finally {
        result.cleanup();
      }
    }, 30000);

    it('submits a default popup input value through native FormData before the popup opens', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'form-field-popup-input',
        defaultValue: 'alpha',
        onSubmit: handleSubmit,
      });

      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });

    it('server-renders the default popup input value without a form name before hydration', async () => {
      const result = await renderAndHydrate({
        component: AutocompleteSsrHost,
        props: { scenario: 'popup-input', defaultValue: 'alpha' },
        allowPostHydrationIdChange: true,
      });
      try {
        const ssrDiv = document.createElement('div');
        ssrDiv.innerHTML = result.ssrHtml;
        const namedInputs = Array.from(ssrDiv.querySelectorAll('input')).filter(
          (element) => element.getAttribute('name') === 'search',
        );
        expect(namedInputs).toHaveLength(0);
        expect(ssrDiv.querySelector('[data-testid="input"]')).toBe(null);
      } finally {
        result.cleanup();
      }
    }, 30000);

    it('triggers native validation when required and empty', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'form-required-error' });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByText('Submit'));

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');
    });

    it('clears external errors on change', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'form-errors-clear',
        formErrors: { autocomplete: 'test' },
      });

      expect(screen.getByTestId('error')).toHaveTextContent('test');

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      await user.type(input, 'test input');
      await flushMicrotasks();

      expect(screen.queryByTestId('error')).toBe(null);
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('submits the input value directly (not selection value)', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'form-static-items',
        fieldName: 'search',
        staticItems: ['apple', 'banana'],
        onSubmit: handleSubmit,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'appl');
      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('appl');
    });

    it('Enter submits when no item is highlighted', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('search');

      render(AutocompleteRootHost, {
        scenario: 'form-items-submit',
        fieldName: 'search',
        items: ['alpha', 'beta'],
        openOnInputClick: true,
        onSubmit: handleSubmit,
      });

      await user.click(screen.getByRole('combobox'));
      await user.keyboard('{Enter}');

      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    it('pressing Enter in the Input submits the owning form when no item is highlighted', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('q');

      render(AutocompleteRootHost, {
        scenario: 'form-items-submit',
        fieldName: 'q',
        items: ['alpha', 'alpine'],
        submitOnItemClick: true,
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.type(input, 'xyz');
      await user.keyboard('{Enter}');

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('xyz');
    });

    it('pressing Enter in the List when it has focus submits the owning form', async () => {
      const user = userEvent.setup();
      const handleSubmit = createFormDataSpy('q');

      render(AutocompleteRootHost, {
        scenario: 'form-list-enter',
        onSubmit: handleSubmit,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'al');
      await user.keyboard('{ArrowDown}');

      const alphaButton = screen.getByRole('option', { name: 'alpha' });
      expect(alphaButton).toHaveAttribute('data-highlighted');

      const list = screen.getByRole('listbox');
      list.focus();
      await tick();

      await user.keyboard('{Enter}');

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.results.at(-1)?.value).toBe('alpha');
    });
  });

  describe('object item stringification', () => {
    it('filters and displays using label for {label} objects', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'object-label' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await user.type(input, 'can');

      await waitFor(() => {
        expect(screen.getAllByRole('option')).toHaveLength(1);
      });
      await user.click(screen.getByRole('option', { name: 'Canada' }));

      expect(input).toHaveValue('Canada');
    });

    it('uses itemToStringValue when object lacks label', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'object-custom' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await user.type(input, 'can');

      await waitFor(() => {
        expect(screen.getAllByRole('option')).toHaveLength(1);
      });
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(input).toHaveValue('Canada');
    });

    it('filters and displays using value for {value} objects', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'object-value' });

      const input = screen.getByTestId('input');
      await user.type(input, 'can');

      await waitFor(() => {
        expect(screen.getAllByRole('option')).toHaveLength(1);
      });
      await user.click(screen.getByRole('option', { name: 'Canada' }));

      expect(input).toHaveValue('Canada');
    });
  });

  describe('Field', () => {
    it('sets `required` on the visible input', () => {
      render(AutocompleteRootHost, { scenario: 'field-attrs', required: true });
      expect(screen.getByTestId('input')).toHaveAttribute('required');
    });

    it('[data-touched]', async () => {
      render(AutocompleteRootHost, { scenario: 'field-attrs' });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('data-touched');

      await fireEvent.focus(input);
      await fireEvent.blur(input);
      await flushMicrotasks();

      expect(input).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, { scenario: 'field-attrs' });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('data-dirty');

      await user.type(input, 'test');
      await flushMicrotasks();

      expect(input).toHaveAttribute('data-dirty', '');
    });

    describe('[data-filled]', () => {
      it('adds [data-filled] attribute when input has content', async () => {
        const user = userEvent.setup();
        render(AutocompleteRootHost, { scenario: 'field-attrs' });

        const input = screen.getByTestId('input');
        expect(input).not.toHaveAttribute('data-filled');

        await user.type(input, 'test input');
        await flushMicrotasks();

        expect(input).toHaveAttribute('data-filled', '');
      });

      it('adds [data-filled] attribute when already filled with defaultValue', () => {
        render(AutocompleteRootHost, {
          scenario: 'field-attrs',
          defaultValue: 'initial value',
        });

        const input = screen.getByTestId('input');
        expect(input).toHaveAttribute('data-filled');
      });
    });

    it('[data-focused]', async () => {
      render(AutocompleteRootHost, { scenario: 'field-attrs' });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('data-focused');

      await fireEvent.focus(input);
      expect(input).toHaveAttribute('data-focused', '');

      await fireEvent.blur(input);
      expect(input).not.toHaveAttribute('data-focused');
    });

    it('[data-invalid]', () => {
      render(AutocompleteRootHost, { scenario: 'field-attrs', fieldInvalid: true });
      expect(screen.getByTestId('input')).toHaveAttribute('data-invalid', '');
    });

    it('[data-valid]', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'field-attrs',
        fieldValidationMode: 'onBlur',
        required: true,
      });

      const input = screen.getByRole('combobox');
      expect(input).not.toHaveAttribute('data-valid');
      expect(input).not.toHaveAttribute('data-invalid');

      await user.type(input, 'ok');
      input.blur();
      await flushMicrotasks();

      expect(input).toHaveAttribute('data-valid', '');
      expect(input).not.toHaveAttribute('data-invalid');
    });

    it('prop: validate', async () => {
      render(AutocompleteRootHost, {
        scenario: 'field-attrs',
        fieldValidationMode: 'onBlur',
        fieldValidate: () => 'error',
      });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await fireEvent.focus(input);
      await fireEvent.blur(input);
      await flushMicrotasks();
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onSubmit', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'field-attrs',
        fieldValidationMode: 'onSubmit',
        required: true,
        fieldValidate: (value: unknown) => (value === 'one' ? 'error' : null),
      });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.click(screen.getByText('submit'));
      expect(input).toHaveAttribute('aria-invalid', 'true');

      await user.type(input, 'two');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.clear(input);
      await user.type(input, 'one');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      await user.clear(input);
      await user.type(input, 'three');
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('prop: validationMode=onChange', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'field-attrs',
        fieldValidationMode: 'onChange',
        fieldValidate: (value: unknown) => (value === 'invalid' ? 'error' : null),
      });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.type(input, 'invalid');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onBlur', async () => {
      const user = userEvent.setup();
      render(AutocompleteRootHost, {
        scenario: 'field-attrs',
        fieldValidationMode: 'onBlur',
        fieldValidate: (value: unknown) => (value === 'invalid' ? 'error' : null),
      });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.type(input, 'invalid');
      await fireEvent.blur(input);

      await waitFor(() => {
        expect(input).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('Field.Label', () => {
      render(AutocompleteRootHost, { scenario: 'field-label' });
      expect(screen.getByTestId('input')).toHaveAttribute(
        'aria-labelledby',
        screen.getByTestId('label').id,
      );
    });

    it('Field.Description', () => {
      render(AutocompleteRootHost, { scenario: 'field-description' });
      expect(screen.getByTestId('input')).toHaveAttribute(
        'aria-describedby',
        screen.getByTestId('description').id,
      );
    });
  });
});
