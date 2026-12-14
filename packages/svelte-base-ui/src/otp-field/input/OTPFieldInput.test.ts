import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { OTPField, type OTPFieldRootChangeEventDetails } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { describeConformance } from '../../test/describeConformance.js';
import OTPFieldInputUpstreamHost from './__fixtures__/OTPFieldInputUpstreamHost.svelte';

function pasteText(target: HTMLElement, text: string): boolean {
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: {
      getData(type: string) {
        return type === 'text/plain' || type === 'text' ? text : '';
      },
    },
  });
  const result = target.dispatchEvent(pasteEvent);
  flushSync();
  return result;
}

function pasteWithError(target: HTMLElement, error: Error): void {
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: {
      getData() {
        throw error;
      },
    },
  });
  fireEvent(target, pasteEvent);
  flushSync();
}

describe('<OTPField.Input />', () => {
  const modifierKeys = [
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
  ] as const;

  describeConformance(OTPField.Input, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: OTPField.Root,
    wrapperProps: { length: 1 },
    renderTag: 'input',
  }));

  it('renders one textbox per slot', () => {
    render(OTPFieldInputUpstreamHost);
    expect(screen.getAllByRole('textbox')).toHaveLength(6);
  });

  it('moves focus with arrow keys', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(inputs[2]);

    await fireEvent.keyDown(inputs[2]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('moves focus with arrow keys in RTL', async () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'rtl', defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(inputs[2]);

    await fireEvent.keyDown(inputs[2]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('redirects focus to the first empty slot when a later empty slot is focused', () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[4]!.focus();
    flushSync();

    expect(document.activeElement).toBe(inputs[2]);
  });

  it('moves focus to the next slot after typing', async () => {
    render(OTPFieldInputUpstreamHost);

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[0]!.focus();
    flushSync();

    await fireEvent.change(inputs[0]!, { target: { value: '1' } });
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('selects the last slot after typing into it for the first time', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12345' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    const lastInput = inputs[5]!;
    lastInput.focus();
    flushSync();

    await fireEvent.change(lastInput, { target: { value: '6' } });

    expect(document.activeElement).toBe(lastInput);
    expect(lastInput.selectionStart).toBe(0);
    expect(lastInput.selectionEnd).toBe(1);
  });

  it('keeps focus in place when typing is canceled', async () => {
    render(OTPFieldInputUpstreamHost, {
      onValueChange: (_val: string, eventDetails: OTPFieldRootChangeEventDetails) => {
        eventDetails.cancel();
      },
    });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[0]!.focus();
    flushSync();

    await fireEvent.change(inputs[0]!, { target: { value: '1' } });

    expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
    expect(document.activeElement).toBe(inputs[0]);
  });

  it('keeps the filled slot selected when typing an invalid character', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1' });

    const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
    firstInput!.focus();
    flushSync();

    await fireEvent.change(firstInput!, { target: { value: 'a' } });

    expect(firstInput).toHaveValue('1');
    expect(document.activeElement).toBe(firstInput);
    expect(firstInput!.selectionStart).toBe(0);
    expect(firstInput!.selectionEnd).toBe(1);
  });

  it('commits an IME composition once on compositionend instead of per intermediate change', async () => {
    const onValueChange = vi.fn();

    render(OTPFieldInputUpstreamHost, { validationType: 'alphanumeric', onValueChange });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    const firstInput = inputs[0]!;
    firstInput.focus();
    flushSync();

    await fireEvent.compositionStart(firstInput);
    await fireEvent.change(firstInput, { target: { value: 'd' } });
    await fireEvent.change(firstInput, { target: { value: 'dd' } });
    await fireEvent.change(firstInput, { target: { value: 'ddd' } });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(inputs.map((input) => input.value)).toEqual(['ddd', '', '', '', '', '']);

    await fireEvent.compositionEnd(firstInput, { target: { value: 'ddd' } });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith('ddd', expect.anything());
    expect(inputs.map((input) => input.value)).toEqual(['d', 'd', 'd', '', '', '']);
    expect(document.activeElement).toBe(inputs[3]);
  });

  it('reports characters rejected from a committed IME composition', async () => {
    const onValueChange = vi.fn();
    const onValueInvalid = vi.fn();

    render(OTPFieldInputUpstreamHost, { onValueChange, onValueInvalid });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    const firstInput = inputs[0]!;
    firstInput.focus();
    flushSync();

    await fireEvent.compositionStart(firstInput);
    await fireEvent.change(firstInput, { target: { value: '1a' } });

    expect(onValueInvalid).not.toHaveBeenCalled();

    await fireEvent.compositionEnd(firstInput, { target: { value: '1a' } });

    expect(onValueInvalid).toHaveBeenCalledTimes(1);
    expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1a');
    expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith('1', expect.anything());
    expect(inputs.map((input) => input.value)).toEqual(['1', '', '', '', '', '']);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('ignores keyboard commands while a composition is buffered', async () => {
    const onValueChange = vi.fn();

    render(OTPFieldInputUpstreamHost, {
      validationType: 'alphanumeric',
      defaultValue: '12',
      onValueChange,
    });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    const thirdInput = inputs[2]!;
    thirdInput.focus();
    flushSync();

    await fireEvent.compositionStart(thirdInput);
    await fireEvent.change(thirdInput, { target: { value: 'a' } });

    await fireEvent.keyDown(thirdInput, { key: 'Backspace' });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(thirdInput);
    expect(inputs.map((input) => input.value)).toEqual(['1', '2', 'a', '', '', '']);

    await fireEvent.compositionEnd(thirdInput, { target: { value: '' } });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '', '', '', '']);
  });

  it.each([{ prop: 'disabled' as const }, { prop: 'readOnly' as const }])(
    'does not commit a composition that ends after the field becomes $prop',
    async ({ prop }) => {
      const onValueChange = vi.fn();

      const { rerender } = render(OTPFieldInputUpstreamHost, {
        validationType: 'alphanumeric',
        onValueChange,
      });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      const firstInput = inputs[0]!;
      firstInput.focus();
      flushSync();

      await fireEvent.compositionStart(firstInput);
      await fireEvent.change(firstInput, { target: { value: 'abc' } });

      await rerender({ validationType: 'alphanumeric', onValueChange, [prop]: true });

      await fireEvent.compositionEnd(firstInput, { target: { value: 'abc' } });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
    },
  );

  it('selects the slot value on mousedown', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1' });

    const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
    await fireEvent.mouseDown(firstInput!);

    expect(firstInput!.selectionStart).toBe(0);
    expect(firstInput!.selectionEnd).toBe(1);
  });

  it('allows a composed mousedown handler to prevent focus', async () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'prevent-mousedown' });

    const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
    expect(await fireEvent.mouseDown(firstInput!)).toBe(false);
    expect(firstInput).not.toHaveFocus();
  });

  // Blocked by shared primitive bug: src/merge-props/mergeProps.ts:297 (makeEventPreventable)
  // DOM FocusEvent is non-cancelable (cancelable=false), so calling event.preventDefault() leaves
  // event.defaultPrevented === false unless mergeProps tracks preventDefault on non-cancelable events.
  it('allows a composed focus handler to prevent internal focus state', () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'prevent-focus' });

    const root = screen.getByTestId('root');
    const input = screen.getByRole<HTMLInputElement>('textbox');

    input.focus();
    flushSync();

    expect(input).toHaveFocus();
    expect(root).not.toHaveAttribute('data-focused');
  });

  // Blocked by shared primitive bug: src/merge-props/mergeProps.ts:297 (makeEventPreventable)
  // (DOM FocusEvent blur is non-cancelable; event.preventDefault() does not flip event.defaultPrevented).
  it('allows a composed blur handler to preserve internal focus state', () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'prevent-blur' });

    const root = screen.getByTestId('root');
    const input = screen.getByRole<HTMLInputElement>('textbox');
    const outside = screen.getByRole('button', { name: 'Outside' });

    input.focus();
    flushSync();
    expect(root).toHaveAttribute('data-focused', '');

    outside.focus();
    flushSync();

    expect(outside).toHaveFocus();
    expect(root).toHaveAttribute('data-focused', '');
  });

  it('moves focus to the next slot when typing the same character into a filled slot', async () => {
    const user = userEvent.setup();
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await user.keyboard('2');
    expect(document.activeElement).toBe(inputs[2]);
  });

  it.each([
    ['ArrowUp', 0],
    ['ArrowDown', 4],
  ] as const)('moves focus to the field boundary with %s', async (key, targetIndex) => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    expect(await fireEvent.keyDown(inputs[1]!, { key })).toBe(false);
    expect(inputs[targetIndex]).toHaveFocus();
  });

  it('stops propagation when ArrowDown moves focus to the empty end slot', async () => {
    const onKeyDown = vi.fn();

    render(OTPFieldInputUpstreamHost, {
      scenario: 'parent-keydown',
      defaultValue: '1234',
      onParentKeyDown: onKeyDown,
    });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    expect(await fireEvent.keyDown(inputs[1]!, { key: 'ArrowDown' })).toBe(false);
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(inputs[4]).toHaveFocus();
  });

  it('keeps focus on the empty end slot with ArrowDown', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[2]!.focus();
    flushSync();

    expect(await fireEvent.keyDown(inputs[2]!, { key: 'ArrowDown' })).toBe(false);
    expect(inputs[2]).toHaveFocus();
  });

  it('keeps focus on the final slot with ArrowDown when the value is complete', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '123456' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[5]!.focus();
    flushSync();

    expect(await fireEvent.keyDown(inputs[5]!, { key: 'ArrowDown' })).toBe(false);
    expect(inputs[5]).toHaveFocus();
  });

  it('does not reselect the final slot when typing the same character', async () => {
    const user = userEvent.setup();
    render(OTPFieldInputUpstreamHost, { defaultValue: '123456' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    const lastInput = inputs[5]!;
    lastInput.focus();
    flushSync();

    const select = vi.spyOn(lastInput, 'select');
    try {
      await user.keyboard('6');
      expect(select).not.toHaveBeenCalled();
      expect(lastInput).toHaveFocus();
    } finally {
      select.mockRestore();
    }
  });

  it('moves focus to the first slot with Home', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[3]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[3]!, { key: 'Home' });
    expect(document.activeElement).toBe(inputs[0]);
  });

  it('moves focus to the empty end slot with End', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[0]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[0]!, { key: 'End' });
    expect(document.activeElement).toBe(inputs[4]);
  });

  it.each(modifierKeys)(
    'moves focus to the field boundaries with %s + arrow keys',
    async (_label, modifierKey) => {
      render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      inputs[2]!.focus();
      flushSync();

      await fireEvent.keyDown(inputs[2]!, { key: 'ArrowLeft', ...modifierKey });
      expect(document.activeElement).toBe(inputs[0]);

      await fireEvent.keyDown(inputs[0]!, { key: 'ArrowRight', ...modifierKey });
      expect(document.activeElement).toBe(inputs[4]);
    },
  );

  it.each(modifierKeys)(
    'moves focus to the field boundaries with %s + arrow keys in RTL',
    async (_label, modifierKey) => {
      render(OTPFieldInputUpstreamHost, { scenario: 'rtl', defaultValue: '1234' });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      inputs[2]!.focus();
      flushSync();

      await fireEvent.keyDown(inputs[2]!, { key: 'ArrowLeft', ...modifierKey });
      expect(document.activeElement).toBe(inputs[4]);

      await fireEvent.keyDown(inputs[4]!, { key: 'ArrowRight', ...modifierKey });
      expect(document.activeElement).toBe(inputs[0]);
    },
  );

  it('keeps arrow and home/end navigation working in readonly mode', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234', readOnly: true });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(inputs[2]);

    await fireEvent.keyDown(inputs[2]!, { key: 'Home' });
    expect(document.activeElement).toBe(inputs[0]);

    await fireEvent.keyDown(inputs[0]!, { key: 'End' });
    expect(document.activeElement).toBe(inputs[4]);

    await fireEvent.keyDown(inputs[4]!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(inputs[0]);

    await fireEvent.keyDown(inputs[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(inputs[4]);
  });

  it('leaves vertical arrow navigation unhandled in disabled mode', () => {
    const onKeyDown = vi.fn();

    render(OTPFieldInputUpstreamHost, {
      scenario: 'parent-keydown',
      defaultValue: '12',
      disabled: true,
      onParentKeyDown: onKeyDown,
    });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

    const arrowUpEvent = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'ArrowUp',
    });
    const arrowDownEvent = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'ArrowDown',
    });

    expect(inputs[1]!.dispatchEvent(arrowUpEvent)).toBe(true);
    expect(inputs[1]!.dispatchEvent(arrowDownEvent)).toBe(true);
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it('blocks Delete and Backspace from changing the value in readonly mode', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234', readOnly: true });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'Delete' });
    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
    expect(document.activeElement).toBe(inputs[1]);

    await fireEvent.keyDown(inputs[1]!, { key: 'Backspace' });
    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('blocks paste from changing the value in readonly mode', () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234', readOnly: true });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    pasteText(inputs[1]!, '99');

    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('warns in development when clipboard text cannot be read during paste handling', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      inputs[1]!.focus();
      flushSync();

      pasteWithError(inputs[1]!, new DOMException('Blocked', 'SecurityError'));

      expect(inputs.map((input) => input.value)).toEqual(['1', '2', '', '', '', '']);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0]?.[0]).toContain(
        'Base UI: <OTPField.Input> could not read clipboard text during paste handling.',
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('ignores a paste event when clipboard text is unavailable', () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });

    expect(inputs[1]!.dispatchEvent(pasteEvent)).toBe(false);
    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '', '', '', '']);
  });

  it('allows tabbing out of the field from the active slot', async () => {
    const user = userEvent.setup();
    render(OTPFieldInputUpstreamHost, { scenario: 'tab-out' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[0]!.focus();
    flushSync();

    await fireEvent.change(inputs[0]!, { target: { value: '1' } });
    expect(document.activeElement).toBe(inputs[1]);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
  });

  it('deletes the current character and moves focus to the previous slot on backspace', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'Backspace' });

    expect(inputs.map((input) => input.value)).toEqual(['1', '3', '4', '', '', '']);
    expect(document.activeElement).toBe(inputs[0]);
  });

  it('deletes the previous filled slot when backspacing on an empty non-first slot', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[2]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[2]!, { key: 'Backspace' });

    expect(inputs.map((input) => input.value)).toEqual(['1', '', '', '', '', '']);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it.each(modifierKeys)('clears all slots with %s + Backspace', async (_label, modifierKey) => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[2]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[2]!, { key: 'Backspace', ...modifierKey });

    expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
    expect(document.activeElement).toBe(inputs[0]);
  });

  it('keeps focus in place when backspace is canceled', async () => {
    render(OTPFieldInputUpstreamHost, {
      defaultValue: '1234',
      onValueChange: (_val: string, eventDetails: OTPFieldRootChangeEventDetails) => {
        eventDetails.cancel();
      },
    });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'Backspace' });

    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('deletes the current character with Delete without moving focus', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '1234' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'Delete' });

    expect(inputs.map((input) => input.value)).toEqual(['1', '3', '4', '', '', '']);
    expect(document.activeElement).toBe(inputs[1]);
    expect(inputs[1]!.selectionStart).toBe(0);
    expect(inputs[1]!.selectionEnd).toBe(1);
  });

  it('selects the previous slot value after backspacing into the first slot', async () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '12' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[1]!.focus();
    flushSync();

    await fireEvent.keyDown(inputs[1]!, { key: 'Backspace' });

    expect(document.activeElement).toBe(inputs[0]);
    expect(inputs[0]!.selectionStart).toBe(0);
    expect(inputs[0]!.selectionEnd).toBe(1);
  });

  it('keeps focus in place when paste is canceled', () => {
    render(OTPFieldInputUpstreamHost, {
      onValueChange: (_val: string, eventDetails: OTPFieldRootChangeEventDetails) => {
        eventDetails.cancel();
      },
    });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[0]!.focus();
    flushSync();

    pasteText(inputs[0]!, '1234');

    expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
    expect(document.activeElement).toBe(inputs[0]);
  });

  it('replaces values from the middle when pasting into a later slot', () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '123456' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs[2]!.focus();
    flushSync();

    pasteText(inputs[2]!, '99');

    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '9', '9', '5', '6']);
    expect(document.activeElement).toBe(inputs[4]);
  });

  it('marks each input as complete when all slots are filled', () => {
    render(OTPFieldInputUpstreamHost, { defaultValue: '123456' });

    screen.getAllByRole<HTMLInputElement>('textbox').forEach((input) => {
      expect(input).toHaveAttribute('data-complete', '');
    });
  });

  it('adds disabled and readonly state attributes to each slot', async () => {
    const { rerender } = render(OTPFieldInputUpstreamHost, { disabled: true });

    screen.getAllByRole<HTMLInputElement>('textbox').forEach((input) => {
      expect(input).toHaveAttribute('data-disabled', '');
    });

    await rerender({ disabled: false, readOnly: true });

    screen.getAllByRole<HTMLInputElement>('textbox').forEach((input) => {
      expect(input).toHaveAttribute('data-readonly', '');
    });
  });

  it('applies the Field label to every slot', () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'field-label' });

    const label = screen.getByTestId('label');
    const description = screen.getByTestId('description');
    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

    inputs.forEach((input) => {
      expect(input).toHaveAttribute('aria-labelledby', label.id);
      expect(input).not.toHaveAttribute('aria-describedby', description.id);
    });
  });

  it('applies a native label to every slot', () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'native-label' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
    inputs.forEach((input) => {
      expect(input).toHaveAccessibleName('Verification code');
    });
  });

  it('keeps the shared label on the first slot even if an aria-label is provided', () => {
    render(OTPFieldInputUpstreamHost, { scenario: 'native-label-with-aria-label' });

    const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

    expect(inputs[0]).toHaveAccessibleName('Verification code');
    expect(inputs[0]).not.toHaveAttribute('aria-label', 'Character 1 of 6');
    expect(inputs[1]).toHaveAttribute('aria-label', 'Character 2 of 6');
  });

  it('warns when aria-label is provided on the first slot without an associated label', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(OTPFieldInputUpstreamHost, { scenario: 'aria-label-no-label' });

      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0]?.[0]).toContain(
        'Base UI: <OTPField.Input> ignores `aria-label` on the first input.',
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('does not warn for a first-slot aria-label when a native label is associated', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(OTPFieldInputUpstreamHost, { scenario: 'native-label-with-aria-label' });
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('does not warn for a first-slot aria-label when Field.Label is associated', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(OTPFieldInputUpstreamHost, { scenario: 'field-label-with-aria-label' });
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('throws a descriptive error when rendered outside <OTPField.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(OTPField.Input)).toThrow(
        'Base UI: OTPFieldRootContext is missing. OTPField parts must be placed within <OTPField.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
