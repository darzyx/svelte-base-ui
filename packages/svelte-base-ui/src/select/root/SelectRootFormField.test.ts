import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import userEvent from '@testing-library/user-event';
import SelectRootFormFieldHost from '../__fixtures__/SelectRootFormFieldHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('<Select.Root /> Form & Field', () => {
  describe('Form', () => {
    it('submits stringified value to onFormSubmit when itemToStringValue is provided', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const handleFormSubmit = vi.fn();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootFormFieldHost, {
        mode: 'form-submit-object',
        onFormSubmit: handleFormSubmit,
      });

      await user.click(screen.getByText('Submit'));

      expect(handleFormSubmit.mock.calls.length).toBe(1);
      expect(handleFormSubmit.mock.calls[0]![0]).toEqual({ country: 'US' });
    });

    it('triggers native HTML validation on submit', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'form-native-validation' });

      const submit = screen.getByText('Submit');
      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(submit);

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');
    });

    it('clears external errors on change', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootFormFieldHost, { mode: 'form-clear-external-errors' });

      expect(screen.getByTestId('error')).toHaveTextContent('test');

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');

      await user.click(trigger);
      await vi.advanceTimersByTimeAsync(200);

      const option = await screen.findByRole('option', { name: 'b' });
      await user.click(option);

      expect(screen.queryByTestId('error')).toBe(null);
      expect(trigger).not.toHaveAttribute('aria-invalid');
    });

    it('revalidates immediately after form submission errors', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootFormFieldHost, { mode: 'form-revalidate-after-submit' });

      const submit = screen.getByTestId('submit');
      await user.click(submit);

      expect(screen.getByTestId('error')).toHaveTextContent('required');
      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');

      await user.click(trigger);
      await vi.advanceTimersByTimeAsync(200);
      await user.click(await screen.findByRole('option', { name: 'b' }));

      expect(screen.queryByTestId('error')).toBe(null);
      expect(trigger).not.toHaveAttribute('aria-invalid');
    });
  });

  describe('Field', () => {
    it('[data-touched]', async () => {
      render(SelectRootFormFieldHost, { mode: 'field-basic' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('data-dirty');

      fireEvent.focus(trigger);
      fireEvent.blur(trigger);
      await flushMicrotasks();

      expect(trigger).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootFormFieldHost, { mode: 'field-basic' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('data-dirty');

      await user.click(trigger);
      await vi.advanceTimersByTimeAsync(200);

      const option = await screen.findByRole('option', { name: 'Option 1' });
      await user.keyboard('{ArrowDown}');
      await user.click(option);
      await flushMicrotasks();

      expect(trigger).toHaveAttribute('data-dirty', '');
    });

    describe('[data-filled]', () => {
      it('adds [data-filled] attribute when filled', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        render(SelectRootFormFieldHost, { mode: 'field-basic' });

        const trigger = screen.getByTestId('trigger');
        expect(trigger).not.toHaveAttribute('data-filled');

        await user.click(trigger);
        await vi.advanceTimersByTimeAsync(200);

        const option = await screen.findByRole('option', { name: 'Option 1' });
        await user.keyboard('{ArrowDown}');
        await user.click(option);
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('data-filled', '');

        await user.click(trigger);
        await vi.advanceTimersByTimeAsync(200);

        const select = await screen.findByRole('listbox');
        expect(select).not.toHaveAttribute('data-filled');
      });

      it('adds [data-filled] attribute when already filled', () => {
        render(SelectRootFormFieldHost, { mode: 'field-filled-default' });
        expect(screen.getByTestId('trigger')).toHaveAttribute('data-filled');
      });

      it('does not add [data-filled] attribute when single value serializes to empty string', () => {
        render(SelectRootFormFieldHost, { mode: 'field-filled-empty-string' });
        expect(screen.getByTestId('trigger')).not.toHaveAttribute('data-filled');
      });

      it('does not add [data-filled] attribute when a non-string value serializes to empty string', () => {
        render(SelectRootFormFieldHost, { mode: 'field-filled-empty-object' });
        expect(screen.getByTestId('trigger')).not.toHaveAttribute('data-filled');
      });

      it('does not add [data-filled] attribute when multiple value is empty', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        render(SelectRootFormFieldHost, { mode: 'field-filled-multiple' });

        const trigger = screen.getByTestId('trigger');
        expect(trigger).not.toHaveAttribute('data-filled');

        await user.click(trigger);
        await vi.advanceTimersByTimeAsync(200);

        const option = await screen.findByRole('option', { name: 'Option 1' });
        await user.click(option);
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('data-filled', '');

        await user.click(option);
        await flushMicrotasks();

        expect(trigger).not.toHaveAttribute('data-filled');
      });

      it('does not add [data-filled] attribute when multiple defaultValue is empty array', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        render(SelectRootFormFieldHost, { mode: 'field-filled-multiple-empty-default' });

        const trigger = screen.getByTestId('trigger');
        expect(trigger).not.toHaveAttribute('data-filled');

        await user.click(trigger);
        await vi.advanceTimersByTimeAsync(200);

        const option = await screen.findByRole('option', { name: 'Option 1' });
        await user.click(option);
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('data-filled', '');

        await user.click(option);
        await flushMicrotasks();

        expect(trigger).not.toHaveAttribute('data-filled');
      });
    });

    it('[data-focused]', () => {
      render(SelectRootFormFieldHost, { mode: 'field-basic' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('data-focused');

      fireEvent.focus(trigger);
      expect(trigger).toHaveAttribute('data-focused', '');

      fireEvent.blur(trigger);
      expect(trigger).not.toHaveAttribute('data-focused');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused trigger becomes disabled', async () => {
        const { rerender } = render(SelectRootFormFieldHost, { mode: 'field-focused-no-blur' });

        const trigger = screen.getByTestId('first');
        flushSync(() => trigger.focus());
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({ firstDisabled: true });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
        expect(trigger).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused trigger unmounts', async () => {
        const { rerender } = render(SelectRootFormFieldHost, { mode: 'field-focused-no-blur' });

        flushSync(() => screen.getByTestId('first').focus());
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({ firstMounted: false });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });
    });

    it('does not mark as touched when focus moves into the popup', async () => {
      const validateSpy = vi.fn(() => 'error');
      render(SelectRootFormFieldHost, { mode: 'field-popup-blur', validate: validateSpy });

      const trigger = screen.getByTestId('trigger');
      fireEvent.focus(trigger);
      fireEvent.click(trigger);
      await flushMicrotasks();

      const listbox = screen.getByRole('listbox');
      fireEvent.blur(trigger, { relatedTarget: listbox });
      fireEvent.focus(listbox);
      await flushMicrotasks();

      expect(validateSpy.mock.calls.length).toBe(0);
      expect(trigger).toHaveAttribute('data-focused', '');
      expect(trigger).not.toHaveAttribute('data-touched');
      expect(trigger).not.toHaveAttribute('aria-invalid');
    });

    it('validates when the popup is blurred', async () => {
      const validateSpy = vi.fn(() => 'error');
      render(SelectRootFormFieldHost, { mode: 'field-popup-blur', validate: validateSpy });

      const trigger = screen.getByTestId('trigger');
      const outside = screen.getByTestId('outside');

      fireEvent.focus(trigger);
      fireEvent.click(trigger);
      await flushMicrotasks();

      const listbox = screen.getByRole('listbox');
      fireEvent.blur(trigger, { relatedTarget: listbox });
      fireEvent.focus(listbox);

      fireEvent.focusOut(listbox, { relatedTarget: outside });
      fireEvent.blur(listbox, { relatedTarget: outside });
      fireEvent.focus(outside);

      await waitFor(() => {
        expect(validateSpy.mock.calls.length).toBe(1);
      });

      await waitFor(() => {
        expect(trigger).toHaveAttribute('data-touched', '');
      });
      expect(trigger).not.toHaveAttribute('data-focused');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validate', async () => {
      render(SelectRootFormFieldHost, { mode: 'field-validate' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('aria-invalid');

      fireEvent.focus(trigger);
      fireEvent.blur(trigger);
      await flushMicrotasks();

      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('passes raw value to validate when itemToStringValue is provided', async () => {
      const validateSpy = vi.fn((value: unknown) => {
        expect(value).toEqual({ code: 'US', label: 'United States' });
        return 'error';
      });
      render(SelectRootFormFieldHost, { mode: 'field-validate-raw', validate: validateSpy });

      const trigger = screen.getByTestId('trigger');
      fireEvent.focus(trigger);
      fireEvent.blur(trigger);

      await waitFor(() => {
        expect(validateSpy.mock.calls.length).toBe(1);
      });
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validateMode=onSubmit', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'field-validate-on-submit' });

      const trigger = screen.getByRole('combobox');
      expect(trigger).not.toHaveAttribute('aria-invalid');

      await user.click(screen.getByText('submit'));
      expect(trigger).toHaveAttribute('aria-invalid', 'true');

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');
      expect(trigger).not.toHaveAttribute('aria-invalid');

      await user.click(trigger);
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');

      await user.click(trigger);
      await user.keyboard('{ArrowUp}');
      await user.keyboard('{Enter}');
      await flushMicrotasks();
      expect(trigger).not.toHaveAttribute('aria-invalid');
    });

    it('prop: validationMode=onChange', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'field-validate-on-change' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('aria-invalid');

      await user.click(trigger);
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('revalidates when the controlled value changes externally', async () => {
      const validateSpy = vi.fn((value: unknown) => ((value as string) === 'b' ? 'error' : null));
      render(SelectRootFormFieldHost, {
        mode: 'field-revalidate-external',
        validate: validateSpy,
      });

      const trigger = screen.getByTestId('trigger');
      const toggle = screen.getByText('Select externally');

      expect(trigger).not.toHaveAttribute('aria-invalid');
      const initialCallCount = validateSpy.mock.calls.length;

      fireEvent.click(toggle);
      await flushMicrotasks();

      expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
      expect(validateSpy.mock.lastCall?.[0]).toBe('b');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onBlur', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'field-validate-on-blur' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('aria-invalid');

      await user.click(trigger);
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      fireEvent.blur(trigger);
      await flushMicrotasks();

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('Field.Label', () => {
      render(SelectRootFormFieldHost, { mode: 'field-label-non-native' });
      expect(screen.getByTestId('trigger')).toHaveAttribute(
        'aria-labelledby',
        screen.getByTestId('label').id,
      );
    });

    it('Select.Label', () => {
      render(SelectRootFormFieldHost, { mode: 'select-label' });
      expect(screen.getByTestId('trigger')).toHaveAttribute(
        'aria-labelledby',
        screen.getByTestId('label').id,
      );
    });

    it('does not set fallback aria-labelledby when no label is rendered', async () => {
      render(SelectRootFormFieldHost, { mode: 'no-label-fallback' });
      await waitFor(() => {
        expect(screen.getByTestId('trigger')).not.toHaveAttribute('aria-labelledby');
      });
    });

    it('updates Select.Label linkage when root id changes', async () => {
      const { rerender } = render(SelectRootFormFieldHost, {
        mode: 'select-label-id-change',
        id: 'first',
      });

      await rerender({ id: 'second' });

      const label = screen.getByTestId('label');
      const trigger = screen.getByTestId('trigger');
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-labelledby', 'second-label');
      });
      expect(trigger).toHaveAttribute('id', 'second');
      expect(label).toHaveAttribute('id', 'second-label');
    });

    it('Select.Label focuses trigger without opening', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'select-label-focus' });

      await user.click(screen.getByTestId('label'));

      expect(screen.getByTestId('trigger')).toHaveFocus();
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('Field.Label links to trigger and focuses it', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'field-label-click' });

      const label = screen.getByTestId<HTMLLabelElement>('label');
      const trigger = screen.getByTestId('trigger');

      expect(label).toHaveAttribute('for', trigger.id);
      expect(trigger).toHaveAttribute('id', label.htmlFor);

      await user.click(label);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toHaveFocus();
      });
    });

    it('Field.Label links to trigger when trigger has an explicit id', async () => {
      const user = userEvent.setup();
      render(SelectRootFormFieldHost, { mode: 'field-label-explicit-id' });

      const label = screen.getByTestId<HTMLLabelElement>('label');
      const trigger = screen.getByTestId('trigger');

      expect(trigger).toHaveAttribute('id', 'x-id');
      expect(label).toHaveAttribute('for', 'x-id');
      expect(trigger).toHaveAttribute('id', label.htmlFor);

      await user.click(label);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toHaveFocus();
      });
    });

    it('Field.Description', () => {
      render(SelectRootFormFieldHost, { mode: 'field-description' });

      expect(screen.getByTestId('trigger')).toHaveAttribute(
        'aria-describedby',
        `external-description ${screen.getByTestId('description').id}`,
      );
    });
  });
});
