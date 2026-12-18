import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../internals/reasons.js';
import type { SelectPopupState } from './types.js';
import SelectV110Host from './__fixtures__/SelectV110Host.svelte';

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('Select v1.10.0 regressions', () => {
  describe('#5903: keep controlled value current during item updates', () => {
    it.each([
      { name: 'single', scenario: 'controlled-remove-single' as const, expected: 'bob' },
      { name: 'multiple', scenario: 'controlled-remove-multiple' as const, expected: ['bob'] },
    ])(
      'keeps a new controlled value and focus in $name mode when the previous item is removed in the same update',
      async ({ scenario, expected }) => {
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        render(SelectV110Host, { scenario, onValueChange });

        expect(await screen.findByRole('option', { name: 'dave' })).toHaveAttribute(
          'data-selected',
        );
        const alice = screen.getByRole('option', { name: 'alice' });
        alice.focus();
        expect(alice).toHaveFocus();
        await waitFor(() => {
          expect(alice).toHaveAttribute('data-highlighted');
        });

        fireEvent.click(screen.getByRole('button', { name: 'Update options and value' }));
        await Promise.resolve();

        expect(screen.getByTestId('value').textContent).toBe(JSON.stringify(expected));
        expect(screen.getByRole('option', { name: 'bob' })).toHaveAttribute('data-selected');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(alice).toHaveFocus();
        expect(alice).toHaveAttribute('data-highlighted');

        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('option', { name: 'bob' })).toHaveFocus();
      },
    );

    it('uses the current multiple setting when options and value change together', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'controlled-multiple-switch', onValueChange });

      expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-multiselectable');
      expect(screen.getByRole('option', { name: 'carol' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Update selection' }));

      expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
      expect(screen.queryByRole('option', { name: 'carol' })).not.toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'alice' })).toHaveAttribute('data-selected', '');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('uses the current comparator when options and value change together', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'controlled-comparator-switch', onValueChange });

      await user.click(screen.getByRole('button', { name: 'Update selection' }));

      expect(screen.getByRole('option', { name: 'bob' })).toHaveAttribute('data-selected', '');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('keeps the value when item values are recreated without isItemEqualToValue', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'recreated-values-no-comparator', onValueChange });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeVisible();
      });
      expect(trigger).toHaveTextContent('bob');

      fireEvent.click(screen.getByTestId('refetch'));
      await Promise.resolve();

      expect(onValueChange).not.toHaveBeenCalled();
      expect(trigger).toHaveTextContent('bob');
    });
  });

  describe('#6462 & #6549: selected index & open on value set as popup opens', () => {
    it('highlights the selected item when it mounts after the value changed while open', async () => {
      const { rerender } = render(SelectV110Host, {
        scenario: 'selected-index-open',
        controlledValue: 'a',
        controlledOptions: ['a', 'b'],
      });
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
      });

      await rerender({
        scenario: 'selected-index-open',
        controlledValue: 'c',
        controlledOptions: ['a', 'b'],
      });
      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');

      await rerender({
        scenario: 'selected-index-open',
        controlledValue: 'c',
        controlledOptions: ['a', 'b', 'c'],
      });
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-highlighted');
      });
    });

    it('highlights an open item whose value changes to the selected value', async () => {
      const { rerender } = render(SelectV110Host, {
        scenario: 'selected-index-open',
        controlledValue: 'z',
        controlledOptions: ['a', 'b', 'c'],
      });
      const optionC = screen.getByRole('option', { name: 'c' });
      expect(optionC).not.toHaveAttribute('data-highlighted');

      await rerender({
        scenario: 'selected-index-open',
        controlledValue: 'z',
        controlledOptions: ['a', 'b', 'c'],
        valueOverrides: { c: 'z' },
      });
      await waitFor(() => {
        expect(optionC).toHaveAttribute('data-highlighted');
      });
    });

    it('opens on the selected item after the controlled value changed while closed', async () => {
      const user = userEvent.setup();
      const { rerender } = render(SelectV110Host, {
        scenario: 'selected-index-closed-change',
        controlledValue: 'a',
      });
      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
      });
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await rerender({ scenario: 'selected-index-closed-change', controlledValue: 'c' });
      await user.click(screen.getByTestId('trigger'));

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-highlighted');
      });
    });

    it('opens on the selected item when item values are new objects on every render', async () => {
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'selected-index-recreated-objects' });
      await user.click(screen.getByTestId('trigger'));

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-highlighted');
      });
    });

    it.each([
      { name: 'string', scenario: 'open-on-value-set-string' as const, expected: 'carol' },
      { name: 'object', scenario: 'open-on-value-set-object' as const, expected: { id: 'carol' } },
    ])(
      'opens on the $name value that onOpenChange sets as the popup opens (#6549)',
      async ({ scenario, expected }) => {
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        render(SelectV110Host, { scenario, onValueChange });

        const selectValue = screen.getByTestId('value');
        expect(selectValue.textContent).toBe('alice');

        const trigger = screen.getByTestId('trigger');
        trigger.focus();
        await user.keyboard('{ArrowDown}');

        const carol = await screen.findByRole('option', { name: 'carol' });
        await waitFor(() => {
          expect(carol).toHaveFocus();
        });
        expect(carol).toHaveAttribute('data-highlighted');
        expect(selectValue.textContent).toBe('carol');

        await user.keyboard('{Enter}');
        expect(onValueChange.mock.calls[0]![0]).toEqual(expected);
      },
    );

    it('keeps the highlight on an item deselected with the keyboard when item values are recreated', async () => {
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'recreated-values-deselect' });

      await user.click(screen.getByTestId('trigger'));
      const optionB = await screen.findByRole('option', { name: 'b' });
      await waitFor(() => {
        expect(optionB).toHaveFocus();
      });
      expect(optionB).toHaveAttribute('data-highlighted');

      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(optionB).toHaveAttribute('aria-selected', 'false');
      });
      expect(optionB).toHaveAttribute('data-highlighted');
      expect(optionB).toHaveFocus();
    });
  });

  describe('#6048, #5951, #6064: trigger mouseup listener lifecycle & shadow DOM', () => {
    async function pressTrigger(
      options: {
        container?: ShadowRoot;
        onOpenChange?: any;
        release?: boolean;
      } = {},
    ) {
      const view = render(SelectV110Host, {
        scenario: 'trigger-release',
        portalContainer: options.container,
        onOpenChange: options.onOpenChange,
      });
      const trigger = screen.getByTestId('trigger');
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 100, 40));
      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });
      if (options.release) {
        fireEvent.mouseUp(trigger, { button: 0, clientX: 150, clientY: 120 });
      }
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
      return { ...view, trigger };
    }

    it('ignores a later release when the opening press was released immediately (#6048)', async () => {
      const onOpenChange = vi.fn();
      const { trigger } = await pressTrigger({ onOpenChange, release: true });
      onOpenChange.mockClear();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      fireEvent.mouseUp(document.body, { button: 0, clientX: 10, clientY: 10 });
      await Promise.resolve();

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('keeps the popup open when the press is released inside a popup in a shadow root (#6064)', async () => {
      const host = document.createElement('div');
      document.body.append(host);
      const shadowRoot = host.attachShadow({ mode: 'open' });

      try {
        const { trigger } = await pressTrigger({ container: shadowRoot });
        const popup = shadowRoot.querySelector('[role="listbox"]');
        expect(popup).not.toBe(null);

        fireEvent.mouseUp(popup!, { button: 0, clientX: 500, clientY: 500 });
        await Promise.resolve();

        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      } finally {
        host.remove();
      }
    });

    it('ignores a held press released after the popup closed and reopened (#5951)', async () => {
      const user = userEvent.setup();
      const { trigger } = await pressTrigger();

      await user.keyboard('[Escape]');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      trigger.focus();
      await user.keyboard('[ArrowDown]');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      fireEvent.mouseUp(document.body, { button: 0, clientX: 10, clientY: 10 });
      await Promise.resolve();

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('removes its document mouseup listener when unmounted during the opening press (#5951)', async () => {
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
      const getCapture = (options: boolean | EventListenerOptions | undefined) =>
        typeof options === 'boolean' ? options : Boolean(options?.capture);

      try {
        const { unmount, trigger } = await pressTrigger();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        const added = addEventListenerSpy.mock.calls.filter(([type]) => type === 'mouseup');
        expect(added.length).toBeGreaterThan(0);

        unmount();

        const leftover = added.filter(
          ([, listener, options]) =>
            !removeEventListenerSpy.mock.calls.some(
              ([type, removed, removeOptions]) =>
                type === 'mouseup' &&
                removed === listener &&
                getCapture(removeOptions) === getCapture(options),
            ),
        );
        expect(leftover).toEqual([]);
      } finally {
        addEventListenerSpy.mockRestore();
        removeEventListenerSpy.mockRestore();
      }
    });
  });

  describe('#6117 & #5957: data-instant on popup and positioner', () => {
    it('is "dismiss" when Escape closes the popup', async () => {
      const closingInstants: Array<string | undefined> = [];
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'data-instant',
        onRecordInstant(state: SelectPopupState) {
          if (!state.open) {
            closingInstants.push(state.instant);
          }
        },
      });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveFocus();
      });
      expect(screen.getByTestId('popup')).not.toHaveAttribute('data-instant');

      closingInstants.length = 0;
      await user.keyboard('{Escape}');

      expect(screen.getByTestId('popup')).not.toHaveAttribute('data-open');
      expect(closingInstants[0]).toBe('dismiss');
    });

    it('is "click" on the popup and positioner when keyboard Enter or ArrowDown opens', async () => {
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'data-instant' });

      screen.getByTestId('trigger').focus();
      await user.keyboard('{Enter}');
      expect(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'click');
      expect(screen.getByTestId('positioner')).toHaveAttribute('data-instant', 'click');

      await user.keyboard('{Escape}');
      screen.getByTestId('trigger').focus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'click');
      expect(screen.getByTestId('positioner')).toHaveAttribute('data-instant', 'click');
    });

    it('is "click" when a keyboard press on an item closes the popup', async () => {
      const closingInstants: Array<string | undefined> = [];
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'data-instant',
        onRecordInstant(state: SelectPopupState) {
          if (!state.open) {
            closingInstants.push(state.instant);
          }
        },
      });
      await user.click(screen.getByTestId('trigger'));
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
      });

      closingInstants.length = 0;
      await user.keyboard('{Enter}');

      expect(screen.getByTestId('trigger')).toHaveTextContent('a');
      expect(closingInstants[0]).toBe('click');
    });

    it('is absent when a mouse press on an item closes the popup', async () => {
      const closingInstants: Array<string | undefined> = [];
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'data-instant',
        onRecordInstant(state: SelectPopupState) {
          if (!state.open) {
            closingInstants.push(state.instant);
          }
        },
      });

      await user.click(screen.getByTestId('trigger'));
      closingInstants.length = 0;
      await user.click(screen.getByRole('option', { name: 'a' }));

      expect(screen.getByTestId('trigger')).toHaveTextContent('a');
      expect(closingInstants.length).toBeGreaterThan(0);
      expect(closingInstants[0]).toBe(undefined);
    });

    it('is absent when a drag from the trigger releases on an item', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const closingInstants: Array<string | undefined> = [];
      render(SelectV110Host, {
        scenario: 'data-instant',
        onRecordInstant(state: SelectPopupState) {
          if (!state.open) {
            closingInstants.push(state.instant);
          }
        },
      });

      fireEvent.mouseDown(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-open');
      });
      const optionB = screen.getByRole('option', { name: 'b' });
      fireEvent.pointerEnter(optionB, { pointerType: 'mouse' });
      for (let i = 0; i < 4; i += 1) {
        fireEvent.pointerMove(optionB, { pointerType: 'mouse', buttons: 1, movementY: 2 });
      }
      await vi.advanceTimersByTimeAsync(100);
      closingInstants.length = 0;
      fireEvent.mouseUp(optionB);

      await waitFor(() => {
        expect(screen.getByTestId('trigger')).toHaveTextContent('b');
      });
      expect(closingInstants.length).toBeGreaterThan(0);
      expect(closingInstants[0]).toBe(undefined);
    });

    it('is removed when a controlled open reopens the popup after a dismissal', async () => {
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'data-instant-controlled' });
      await user.click(screen.getByTestId('trigger'));
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(screen.getByRole('button', { name: 'Open externally' }));

      expect(screen.getByTestId('popup')).toHaveAttribute('data-open');
      expect(screen.getByTestId('popup')).not.toHaveAttribute('data-instant');
    });
  });

  describe('#5999 & #6049: hidden input type, zero-size pinned style, and invalid growth', () => {
    it('uses type="hidden" outside Field without name, autoComplete, required, or inputRef', () => {
      const { container } = render(SelectV110Host, { scenario: 'hidden-input' });
      const input = container.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'hidden');
      expect(input.style.width).toBe('0px');
      expect(input.style.height).toBe('0px');
    });

    it.each([
      { label: 'name', props: { hiddenInputProps: { name: 'fruit' } } },
      { label: 'autoComplete', props: { hiddenInputProps: { autoComplete: 'country' } } },
      { label: 'required', props: { hiddenInputProps: { required: true } } },
      { label: 'Field.Root', props: { inField: true } },
      { label: 'inputRef', props: { passInputRef: true } },
    ])('omits type="hidden" when $label is present', ({ props }) => {
      const { container } = render(SelectV110Host, { scenario: 'hidden-input', ...props });
      const input = container.querySelector('input')!;
      expect(input).not.toHaveAttribute('type', 'hidden');
    });

    it('grows unnamed hidden input to 1px x 1px on invalid event (#6049)', () => {
      const { container } = render(SelectV110Host, {
        scenario: 'hidden-input',
        hiddenInputProps: { required: true },
      });
      const input = container.querySelector('input')!;
      expect(input.style.width).toBe('0px');
      expect(input.style.height).toBe('0px');

      fireEvent.invalid(input);

      expect(input.style.width).toBe('1px');
      expect(input.style.height).toBe('1px');
    });
  });

  describe('#6465: enable trigger in same commit that re-enables root', () => {
    it('enables the trigger before a parent $effect runs', async () => {
      const seen: Array<{ disabled: boolean; tabIndex: number }> = [];
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'enable-trigger-same-flush',
        usePreEffectForDisabled: false,
        onDisabledCheck: (entry: { disabled: boolean; tabIndex: number }) => seen.push(entry),
      });

      const trigger = screen.getByRole('combobox');
      expect(trigger).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'enable' }));

      expect(seen).toEqual([{ disabled: false, tabIndex: 0 }]);
      expect(trigger).toHaveFocus();
    });
  });

  describe('#6358: register rendered id of Select.Label and Select.GroupLabel', () => {
    it('labels the trigger with the id of the Select.Label render element', () => {
      render(SelectV110Host, { scenario: 'label-render-custom-id' });
      expect(screen.getByText('Fruit')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when Select.Label render removes it', () => {
      render(SelectV110Host, { scenario: 'label-render-removed-id' });
      expect(screen.getByText('Fruit')).not.toHaveAttribute('id');
      expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-labelledby');
    });

    it('labels the group with the id of the Select.GroupLabel render element', () => {
      render(SelectV110Host, { scenario: 'group-label-render-custom-id' });
      expect(screen.getByText('Fruits')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when Select.GroupLabel render removes it', () => {
      render(SelectV110Host, { scenario: 'group-label-render-removed-id' });
      expect(screen.getByText('Fruits')).not.toHaveAttribute('id');
      expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
    });
  });

  describe('#6111: unified open-change rules & closing before attach', () => {
    it('reports a close after the parent declined an open without canceling it', async () => {
      const onOpenChange = vi.fn();
      let closeFn: (() => void) | undefined;
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'close-after-declined-open',
        onOpenChange,
        onRegisterClose: (fn: () => void) => (closeFn = fn),
      });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(onOpenChange).toHaveBeenLastCalledWith(
          true,
          expect.objectContaining({ reason: REASONS.triggerPress }),
        );
      });
      expect(screen.queryByRole('listbox')).toBe(null);

      closeFn!();

      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: REASONS.imperativeAction }),
      );
    });

    it('does not report a close after the parent canceled an open', async () => {
      const onOpenChange = vi.fn();
      let closeFn: (() => void) | undefined;
      const user = userEvent.setup();
      render(SelectV110Host, {
        scenario: 'close-after-canceled-open',
        onOpenChange,
        onRegisterClose: (fn: () => void) => (closeFn = fn),
      });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(onOpenChange).toHaveBeenLastCalledWith(
          true,
          expect.objectContaining({ reason: REASONS.triggerPress }),
        );
      });

      closeFn!();

      expect(onOpenChange).toHaveBeenCalledTimes(1);
    });

    it('finishes closing when an effect closes it on mount', async () => {
      const onOpenChangeComplete = vi.fn();
      render(SelectV110Host, { scenario: 'close-before-attach-mount', onOpenChangeComplete });

      await waitFor(() => {
        expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
      });
      // Without trigger focus setting `forceMount`, closing finishes and unmounts the portal cleanly.
      expect(screen.queryByRole('listbox', { hidden: true })).toBe(null);
    });

    it('finishes closing when an effect closes it right after a press opens it', async () => {
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'close-before-attach-press', onOpenChangeComplete });

      await user.click(screen.getByTestId('trigger'));

      await waitFor(() => {
        expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
      });
      expect(screen.getByRole('listbox', { hidden: true })).not.toHaveAttribute(
        'data-ending-style',
      );
    });
  });

  describe('#5931, onItemHighlighted, and finalFocus close type', () => {
    it('focuses the selected item after drag-to-select so arrow navigation continues from it (#5931)', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      render(SelectV110Host, { scenario: 'drag-select-focus' });

      fireEvent.mouseDown(screen.getByTestId('trigger'));
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      const option = screen.getByRole('option', { name: 'two' });
      fireEvent.pointerEnter(option, { pointerType: 'mouse' });
      fireEvent.pointerMove(option, { pointerType: 'mouse', buttons: 1, movementY: 8 });
      expect(option).not.toHaveFocus();

      await vi.advanceTimersByTimeAsync(500);
      fireEvent.mouseUp(option);

      expect(option).toHaveAttribute('aria-selected', 'true');
      expect(option).toHaveFocus();

      fireEvent.keyDown(option, { key: 'ArrowDown' });
      await waitFor(() => expect(screen.getByRole('option', { name: 'three' })).toHaveFocus());
    });

    it('reports onItemHighlighted value, index, and reason across keyboard, hover, typeahead, and close', async () => {
      const onItemHighlighted = vi.fn();
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'on-item-highlighted', onItemHighlighted });
      const reports = () =>
        onItemHighlighted.mock.calls.map(([value, details]) => [
          value,
          details.reason,
          details.index,
        ]);

      screen.getByTestId('trigger').focus();
      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      await user.hover(screen.getByRole('option', { name: 'Cherry' }));
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute('data-highlighted');
      });
      await user.unhover(screen.getByRole('option', { name: 'Cherry' }));
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Cherry' })).not.toHaveAttribute(
          'data-highlighted',
        );
      });
      await user.keyboard('b');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
      });
      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      expect(reports()).toEqual([
        ['apple', REASONS.none, 0],
        ['banana', REASONS.keyboard, 1],
        ['cherry', REASONS.pointer, 2],
        [undefined, REASONS.pointer, -1],
        ['banana', REASONS.keyboard, 1],
        [undefined, REASONS.none, -1],
      ]);
    });

    it('passes the keyboard close type of an item press to a finalFocus function', async () => {
      const finalFocus = vi.fn(() => true);
      const user = userEvent.setup();
      render(SelectV110Host, { scenario: 'final-focus-keyboard', finalFocus });

      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      await user.keyboard('{ArrowDown}');
      await screen.findByRole('listbox');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
      });
      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });
      expect(finalFocus).toHaveBeenLastCalledWith('keyboard');
    });
  });
});
