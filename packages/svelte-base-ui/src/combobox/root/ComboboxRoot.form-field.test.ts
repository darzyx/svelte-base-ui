import { expect, vi, describe, beforeEach, afterEach, it } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import RootFormFieldHost from './__fixtures__/RootFormFieldHost.svelte';
import CompositeComboboxHost from './__fixtures__/CompositeComboboxHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function getHiddenControl(): HTMLInputElement {
  return screen
    .getAllByRole<HTMLInputElement>('textbox', { hidden: true })
    .find((element) => element.getAttribute('aria-hidden') === 'true')!;
}

describe('<Combobox.Root /> (Form, Field, isItemEqualToValue, hover, loopFocus, coverage, Composite)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  describe('Form', () => {
    it('submits stringified value to onFormSubmit when itemToStringValue is provided', async () => {
      const user = userEvent.setup();
      const items = [
        { code: 'US', label: 'United States' },
        { code: 'CA', label: 'Canada' },
      ];
      const handleFormSubmit = vi.fn();

      render(RootFormFieldHost, {
        props: {
          scenario: 'form-stringified',
          items,
          defaultValue: items[0],
          onFormSubmit: handleFormSubmit,
        },
      });

      await user.click(screen.getByText('Submit'));

      expect(handleFormSubmit.mock.calls.length).toBe(1);
      expect(handleFormSubmit.mock.calls[0]?.[0]).toEqual({ country: 'US' });
    });

    describe('serialization for object values', () => {
      const items = [
        { value: 'US', label: 'United States' },
        { value: 'CA', label: 'Canada' },
        { value: 'AU', label: 'Australia' },
      ];

      it('serializes {value,label} objects using their value field', () => {
        render(RootFormFieldHost, {
          props: {
            scenario: 'form-obj-value-label',
            items,
            defaultValue: items[1],
          },
        });

        const hiddenInput = screen.getByDisplayValue('CA');
        expect(hiddenInput.tagName).toBe('INPUT');
        expect(hiddenInput).toHaveAttribute('name', 'country');
      });

      it('serializes multiple {value,label} objects into multiple hidden inputs', () => {
        const values = [items[0], items[2]];
        const { container } = render(RootFormFieldHost, {
          props: {
            scenario: 'form-obj-multi',
            items,
            defaultValue: values,
          },
        });

        const hiddenInputs = container.querySelectorAll('input[name="countries"]');
        expect(hiddenInputs).toHaveLength(values.length);
        values.forEach((item, index) => {
          expect(hiddenInputs[index]).toHaveValue(item.value);
        });
      });

      it('falls back to itemToStringValue when object lacks value', () => {
        const codeItems = [
          { code: 'US', name: 'United States' },
          { code: 'CA', name: 'Canada' },
          { code: 'AU', name: 'Australia' },
        ];

        const { container } = render(RootFormFieldHost, {
          props: {
            scenario: 'form-obj-fallback',
            items: codeItems,
            defaultValue: codeItems[0],
          },
        });

        const hiddenInput = container.querySelector('input[name="country"]');
        expect(hiddenInput).toHaveValue('US');
      });
    });

    it('triggers native HTML validation on submit', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'form-native-validation' } });

      const submit = screen.getByText('Submit');
      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(submit);

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');
    });

    it('focuses trigger and surfaces errors when input is inside popup', async () => {
      const user = userEvent.setup();
      let submittedCalls = 0;
      const handleSubmit = (event: SubmitEvent) => {
        event.preventDefault();
        submittedCalls += 1;
      };

      render(RootFormFieldHost, {
        props: { scenario: 'form-popup-input-error', onSubmit: handleSubmit },
      });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByText('Submit'));
      expect(submittedCalls).toBe(0);

      const trigger = screen.getByTestId('trigger');
      await waitFor(() => expect(trigger).toHaveFocus());
      expect(trigger).toHaveAttribute('data-invalid', '');

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');

      await user.click(trigger);

      const input = await screen.findByTestId('input');
      expect(input).not.toHaveAttribute('data-invalid');
    });

    it('submits when input renders a field-aware input', async () => {
      const user = userEvent.setup();
      const handleFormSubmit = vi.fn();

      render(RootFormFieldHost, {
        props: { scenario: 'form-field-aware-input', onFormSubmit: handleFormSubmit },
      });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('name', 'country');

      await user.click(input);
      await user.click(screen.getByRole('option', { name: 'France' }));
      await user.click(screen.getByText('Submit'));

      expect(handleFormSubmit.mock.calls.length).toBe(1);
      expect(handleFormSubmit.mock.calls[0]?.[0]).toEqual({ country: 'France' });
    });

    it('submits when input inside popup renders a field-aware input', async () => {
      const user = userEvent.setup();
      const handleFormSubmit = vi.fn();

      render(RootFormFieldHost, {
        props: { scenario: 'form-popup-field-aware-input', onFormSubmit: handleFormSubmit },
      });

      await user.click(screen.getByRole('combobox'));
      const input = await screen.findByTestId('input');
      expect(input).not.toHaveAttribute('name');

      await user.click(screen.getByRole('option', { name: 'France' }));

      const hiddenInput = getHiddenControl();
      expect(hiddenInput).toHaveAttribute('name', 'country');
      expect(hiddenInput).toHaveValue('France');

      await user.click(screen.getByText('Submit'));

      expect(handleFormSubmit.mock.calls.length).toBe(1);
      expect(handleFormSubmit.mock.calls[0]?.[0]).toEqual({ country: 'France' });
    });

    it('clears external errors on change', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'form-clear-external-errors' } });

      expect(screen.getByTestId('error')).toHaveTextContent('test');

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      await user.click(input);
      await flushMicrotasks();

      const option = screen.getByRole('option', { name: 'b' });
      await user.click(option);

      expect(screen.queryByTestId('error')).toBe(null);
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('submits on Enter when no item is highlighted (does not prevent)', async () => {
      const user = userEvent.setup();
      let submittedCalls = 0;
      const handleSubmit = (event: SubmitEvent) => {
        event.preventDefault();
        submittedCalls += 1;
      };

      render(RootFormFieldHost, {
        props: { scenario: 'form-enter-no-highlight', onSubmit: handleSubmit },
      });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{Enter}');

      expect(submittedCalls).toBe(1);
    });

    it('prevents submit on Enter when an item is highlighted', async () => {
      const user = userEvent.setup();
      let submittedCalls = 0;
      const handleSubmit = (event: SubmitEvent) => {
        event.preventDefault();
        submittedCalls += 1;
      };

      render(RootFormFieldHost, {
        props: { scenario: 'form-enter-highlighted', onSubmit: handleSubmit },
      });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(submittedCalls).toBe(0);
    });
  });

  describe('Field', () => {
    it('should receive disabled prop from Field.Root', () => {
      render(RootFormFieldHost, { props: { scenario: 'field-disabled' } });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('disabled');

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('disabled');
    });

    it('should receive name prop from Field.Root', () => {
      render(RootFormFieldHost, { props: { scenario: 'field-name' } });

      const hiddenInput = getHiddenControl();
      expect(hiddenInput).toHaveAttribute('name', 'field-combobox');
    });

    it('Field.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id', async () => {
      render(RootFormFieldHost, { props: { scenario: 'field-label-trigger-id' } });

      const label = screen.getByTestId<HTMLLabelElement>('label');
      const trigger = screen.getByTestId('trigger');

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-labelledby', label.id);
      });
      expect(trigger).toHaveAttribute('id', 'x-id');
    });

    it('does not apply validation ARIA attributes to input inside popup', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-popup-no-validation-aria' } });

      const trigger = screen.getByTestId('trigger');
      const description = screen.getByTestId('description');
      const error = screen.getByTestId('error');
      const triggerDescribedBy = trigger.getAttribute('aria-describedby');

      expect(trigger).toHaveAttribute('aria-invalid', 'true');
      expect(triggerDescribedBy).toContain(description.id);
      expect(triggerDescribedBy).toContain(error.id);

      await user.click(trigger);

      const input = await screen.findByTestId('input');

      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).not.toHaveAttribute('aria-describedby');
      expect(input).not.toHaveAttribute('data-valid');
      expect(input).not.toHaveAttribute('data-invalid');
      expect(input).not.toHaveAttribute('data-touched');
      expect(input).not.toHaveAttribute('data-dirty');
      expect(input).not.toHaveAttribute('data-filled');
      expect(input).not.toHaveAttribute('data-focused');
    });

    it('Combobox.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id', async () => {
      render(RootFormFieldHost, { props: { scenario: 'combobox-label-trigger-id' } });

      const label = screen.getByTestId<HTMLDivElement>('label');
      const trigger = screen.getByTestId('trigger');

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-labelledby', label.id);
      });
      expect(trigger).toHaveAttribute('id', 'x-id');
    });

    it('Combobox.Label focuses trigger without opening when input is inside popup', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'combobox-label-focuses-trigger' } });

      await user.click(screen.getByTestId('label'));

      expect(screen.getByTestId('trigger')).toHaveFocus();
      expect(screen.queryByRole('dialog')).toBe(null);
    });

    it('[data-touched]', async () => {
      render(RootFormFieldHost, { props: { scenario: 'field-touched' } });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      expect(input).not.toHaveAttribute('data-dirty');
      expect(trigger).not.toHaveAttribute('data-dirty');

      fireEvent.focus(input);
      fireEvent.blur(input);
      await flushMicrotasks();

      expect(input).toHaveAttribute('data-touched', '');
      expect(trigger).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-dirty' } });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      expect(input).not.toHaveAttribute('data-dirty');
      expect(trigger).not.toHaveAttribute('data-dirty');

      await user.click(input);
      await flushMicrotasks();

      const option = screen.getByRole('option', { name: 'Option 1' });
      await user.keyboard('{ArrowDown}');
      await user.click(option);
      await flushMicrotasks();

      expect(input).toHaveAttribute('data-dirty', '');
      expect(trigger).toHaveAttribute('data-dirty', '');
    });

    it('removes [data-dirty] in multiple mode after returning to the initial value', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-dirty-multi-return' } });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');
      const optionB = screen.getByRole('option', { name: 'b' });

      expect(input).not.toHaveAttribute('data-dirty');
      expect(trigger).not.toHaveAttribute('data-dirty');

      await user.click(optionB);

      await waitFor(() => {
        expect(input).toHaveAttribute('data-dirty', '');
      });
      await waitFor(() => {
        expect(trigger).toHaveAttribute('data-dirty', '');
      });

      await user.click(optionB);

      await waitFor(() => {
        expect(input).not.toHaveAttribute('data-dirty');
      });
      await waitFor(() => {
        expect(trigger).not.toHaveAttribute('data-dirty');
      });
    });

    it('removes [data-dirty] when an equal object value is reselected (different reference)', async () => {
      const user = userEvent.setup();
      const options = [
        { id: 'a', label: 'a' },
        { id: 'b', label: 'b' },
      ];

      render(RootFormFieldHost, {
        props: {
          scenario: 'field-dirty-obj-comparator',
          items: options,
          defaultValue: [{ id: 'a', label: 'a' }],
        },
      });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('data-dirty');

      await user.click(screen.getByRole('option', { name: 'a' }));
      await waitFor(() => {
        expect(trigger).toHaveAttribute('data-dirty', '');
      });

      await user.click(screen.getByRole('option', { name: 'a' }));
      await waitFor(() => {
        expect(trigger).not.toHaveAttribute('data-dirty');
      });
    });

    it('keeps [data-dirty] when the same values are reselected in a different order', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-dirty-multi-order' } });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('data-dirty');

      await user.click(screen.getByRole('option', { name: 'a' }));
      await waitFor(() => {
        expect(trigger).toHaveAttribute('data-dirty', '');
      });

      await user.click(screen.getByRole('option', { name: 'a' }));
      expect(trigger).toHaveAttribute('data-dirty', '');
    });

    describe('[data-filled]', () => {
      it('adds [data-filled] attribute when filled', async () => {
        const user = userEvent.setup();
        render(RootFormFieldHost, { props: { scenario: 'field-filled' } });

        const input = screen.getByTestId('input');
        const trigger = screen.getByTestId('trigger');

        expect(input).not.toHaveAttribute('data-filled');
        expect(trigger).not.toHaveAttribute('data-filled');

        await user.click(input);
        await flushMicrotasks();

        const option = screen.getByRole('option', { name: 'Option 1' });
        await user.keyboard('{ArrowDown}');
        await user.click(option);
        await flushMicrotasks();

        expect(input).toHaveAttribute('data-filled', '');
        expect(trigger).toHaveAttribute('data-filled', '');

        await user.click(input);
        await flushMicrotasks();

        const listbox = screen.getByRole('listbox');
        expect(listbox).not.toHaveAttribute('data-filled');
      });

      it('adds [data-filled] attribute when already filled', () => {
        render(RootFormFieldHost, { props: { scenario: 'field-already-filled' } });

        const input = screen.getByTestId('input');
        const trigger = screen.getByTestId('trigger');

        expect(input).toHaveAttribute('data-filled');
        expect(trigger).toHaveAttribute('data-filled');
      });
    });

    it('[data-focused]', () => {
      render(RootFormFieldHost, { props: { scenario: 'field-focused' } });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      expect(input).not.toHaveAttribute('data-focused');
      expect(trigger).not.toHaveAttribute('data-focused');

      fireEvent.focus(input);
      expect(input).toHaveAttribute('data-focused', '');
      expect(trigger).toHaveAttribute('data-focused', '');

      fireEvent.blur(input);
      expect(input).not.toHaveAttribute('data-focused');
      expect(trigger).not.toHaveAttribute('data-focused');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused input becomes disabled', async () => {
        const { rerender } = render(RootFormFieldHost, {
          props: {
            scenario: 'field-focused-input-toggle',
            firstMounted: true,
            firstDisabled: false,
          },
        });

        const input = screen.getByTestId('first');
        flushSync(() => {
          input.focus();
        });

        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-input-toggle',
          firstMounted: true,
          firstDisabled: true,
        });

        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
        expect(input).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused input unmounts', async () => {
        const { rerender } = render(RootFormFieldHost, {
          props: {
            scenario: 'field-focused-input-toggle',
            firstMounted: true,
            firstDisabled: false,
          },
        });

        flushSync(() => {
          screen.getByTestId('first').focus();
        });

        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-input-toggle',
          firstMounted: false,
          firstDisabled: false,
        });

        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused trigger becomes disabled', async () => {
        const { rerender } = render(RootFormFieldHost, {
          props: {
            scenario: 'field-focused-trigger-toggle',
            triggerDisabled: false,
            triggerMounted: true,
          },
        });

        const trigger = screen.getByTestId('trigger');
        flushSync(() => {
          trigger.focus();
        });

        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-trigger-toggle',
          triggerDisabled: true,
          triggerMounted: true,
        });

        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
        expect(trigger).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused trigger unmounts', async () => {
        const { rerender } = render(RootFormFieldHost, {
          props: {
            scenario: 'field-focused-trigger-toggle',
            triggerDisabled: false,
            triggerMounted: true,
          },
        });

        flushSync(() => {
          screen.getByTestId('trigger').focus();
        });

        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-trigger-toggle',
          triggerDisabled: false,
          triggerMounted: false,
        });

        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });
    });

    it('does not mark as touched when focus moves into the popup', async () => {
      const validateSpy = vi.fn(() => 'error');
      render(RootFormFieldHost, {
        props: { scenario: 'field-popup-no-touched', validate: validateSpy },
      });

      const trigger = screen.getByTestId('trigger');
      fireEvent.focus(trigger);
      fireEvent.click(trigger);
      await flushMicrotasks();

      const popup = screen.getByRole('dialog');
      fireEvent.blur(trigger, { relatedTarget: popup });
      fireEvent.focus(popup);
      await flushMicrotasks();

      expect(validateSpy.mock.calls.length).toBe(0);
      expect(trigger).toHaveAttribute('data-focused', '');
      expect(trigger).not.toHaveAttribute('data-touched');
      expect(trigger).not.toHaveAttribute('aria-invalid');
    });

    it('validates when the popup is blurred', async () => {
      const validateSpy = vi.fn(() => 'error');
      render(RootFormFieldHost, {
        props: { scenario: 'field-popup-blur-validate', validate: validateSpy },
      });

      const trigger = screen.getByTestId('trigger');
      const outside = screen.getByTestId('outside');

      fireEvent.focus(trigger);
      fireEvent.click(trigger);
      await flushMicrotasks();

      const popup = screen.getByRole('dialog');
      fireEvent.blur(trigger, { relatedTarget: popup });
      fireEvent.focus(popup);

      fireEvent.blur(popup, { relatedTarget: outside });
      fireEvent.focus(outside);

      await waitFor(() => {
        expect(validateSpy.mock.calls.length).toBe(1);
      });

      expect(trigger).toHaveAttribute('data-touched', '');
      expect(trigger).not.toHaveAttribute('data-focused');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('[data-invalid]', () => {
      render(RootFormFieldHost, { props: { scenario: 'field-invalid' } });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      expect(input).toHaveAttribute('data-invalid', '');
      expect(trigger).toHaveAttribute('data-invalid', '');
    });

    it('[data-valid]', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-valid' } });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      expect(input).not.toHaveAttribute('data-valid');
      expect(input).not.toHaveAttribute('data-invalid');
      expect(trigger).not.toHaveAttribute('data-valid');
      expect(trigger).not.toHaveAttribute('data-invalid');

      fireEvent.focus(input);
      await user.click(input);
      const option = await screen.findByRole('option', { name: 'Option 1' });

      await user.click(option);
      fireEvent.blur(input);

      await waitFor(() => expect(input).toHaveAttribute('data-valid', ''));
      expect(trigger).toHaveAttribute('data-valid', '');
      expect(input).not.toHaveAttribute('data-invalid');
      expect(trigger).not.toHaveAttribute('data-invalid');
    });

    it('prop: validate', async () => {
      render(RootFormFieldHost, { props: { scenario: 'field-validate' } });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      fireEvent.focus(input);
      fireEvent.blur(input);
      await flushMicrotasks();

      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('passes raw value to validate when itemToStringValue is provided', async () => {
      const items = [
        { code: 'US', label: 'United States' },
        { code: 'CA', label: 'Canada' },
      ];
      const validateSpy = vi.fn((val: unknown) => {
        expect(val).toBe(items[0]);
        return 'error';
      });

      render(RootFormFieldHost, {
        props: {
          scenario: 'field-validate-raw',
          items,
          defaultValue: items[0],
          validate: validateSpy,
        },
      });

      const input = screen.getByTestId('input');
      fireEvent.focus(input);
      fireEvent.blur(input);

      await waitFor(() => {
        expect(validateSpy.mock.calls.length).toBe(1);
      });
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onSubmit', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-validation-onSubmit' } });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.click(screen.getByText('submit'));
      expect(input).toHaveAttribute('aria-invalid', 'true');

      await user.click(input);
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(input).not.toHaveAttribute('aria-invalid');

      const clear = screen.getByTestId('clear');
      await user.click(clear);

      expect(document.activeElement).toBe(input);
      await user.keyboard('{Tab}');

      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onChange', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-validation-onChange' } });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.click(input);
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onBlur', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'field-validation-onBlur' } });

      const input = screen.getByTestId('input');
      expect(input).not.toHaveAttribute('aria-invalid');

      await user.click(input);
      await flushMicrotasks();

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(input).not.toHaveAttribute('aria-invalid');

      fireEvent.blur(input);
      await flushMicrotasks();

      await waitFor(() => {
        expect(input).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('Field.Label', () => {
      render(RootFormFieldHost, { props: { scenario: 'field-label-non-native' } });

      expect(screen.getByTestId('input')).toHaveAttribute(
        'aria-labelledby',
        screen.getByTestId('label').id,
      );
    });

    it('Combobox.Label does not label Combobox.Input and warns when input is the form control', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        render(RootFormFieldHost, { props: { scenario: 'combobox-label-warns-input' } });

        await waitFor(() => {
          expect(errorSpy.mock.calls.length).toBe(1);
        });

        expect(errorSpy.mock.calls[0]?.[0]).toContain(
          'Base UI: <Combobox.Label> labels <Combobox.Trigger> only.',
        );
        expect(screen.getByTestId('input')).not.toHaveAttribute('aria-labelledby');
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('does not set fallback aria-labelledby when no label is rendered', () => {
      render(RootFormFieldHost, { props: { scenario: 'no-fallback-labelledby' } });

      expect(screen.getByTestId('input')).not.toHaveAttribute('aria-labelledby');
    });

    it('updates Combobox.Label linkage when root id changes', async () => {
      const { rerender } = render(RootFormFieldHost, {
        props: { scenario: 'combobox-label-id-change', rootId: 'first' },
      });

      await rerender({ scenario: 'combobox-label-id-change', rootId: 'second' });

      const trigger = screen.getByTestId('trigger');

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-labelledby', 'second-label');
      });
      expect(trigger).toHaveAttribute('id', 'second');
      expect(screen.getByTestId('label')).toHaveAttribute('id', 'second-label');
    });

    it('Field.Description', () => {
      render(RootFormFieldHost, { props: { scenario: 'field-description' } });

      expect(screen.getByTestId('input')).toHaveAttribute(
        'aria-describedby',
        `external-description ${screen.getByTestId('description').id}`,
      );
    });
  });

  describe('prop: isItemEqualToValue', () => {
    it('matches object values using the provided comparator', () => {
      const users = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ];

      render(RootFormFieldHost, {
        props: {
          scenario: 'eq-match-obj',
          items: users,
          value: { id: 2, name: 'Bob' },
        },
      });

      expect(screen.getByTestId('value')).toHaveTextContent('Bob');
      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');
    });

    it('properly deselects object values using the provided comparator', async () => {
      const users = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ];

      render(RootFormFieldHost, {
        props: {
          scenario: 'eq-deselect-obj',
          items: users,
          defaultValue: [{ id: 2, name: 'Bob' }],
        },
      });

      const option = screen.getByRole('option', { name: 'Bob' });
      fireEvent.click(option);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute(
          'aria-selected',
          'false',
        );
      });
    });

    it('passes item as the first comparator argument in multiple mode', async () => {
      const users = [
        { id: 1, name: 'Alice', source: 'item' },
        { id: 2, name: 'Bob', source: 'item' },
      ];

      render(RootFormFieldHost, {
        props: {
          scenario: 'eq-item-first-arg',
          items: users,
          defaultValue: [{ id: 2, name: 'Bob', source: 'selected' }],
        },
      });

      const option = screen.getByRole('option', { name: 'Bob' });
      expect(option).toHaveAttribute('aria-selected', 'true');

      fireEvent.click(option);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute(
          'aria-selected',
          'false',
        );
      });
    });

    it('does not call comparator with null when clearing the value', async () => {
      const user = userEvent.setup();
      const users = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ];

      const compare = vi.fn((item: any, val: any) => {
        if (val == null) {
          throw new Error('Compared against null');
        }
        return item.id === val.id;
      });

      let hiddenInput: HTMLInputElement | null = null;

      render(RootFormFieldHost, {
        props: {
          scenario: 'eq-no-null-on-clear',
          items: users,
          defaultValue: users[0],
          isItemEqualToValue: compare,
          onCaptureInputRef: (el: HTMLInputElement | null) => {
            hiddenInput = el;
          },
        },
      });

      const clear = await screen.findByTestId('clear');
      await user.click(clear);

      await waitFor(() => {
        expect(hiddenInput?.value ?? '').toBe('');
      });

      expect(compare.mock.calls.length).toBeGreaterThan(0);
      compare.mock.calls.forEach((call) => {
        expect(call[1]).not.toBe(null);
      });
    });

    it('does not call comparator with undefined when items load asynchronously after opening', async () => {
      const user = userEvent.setup();
      interface Country {
        code: string;
        label: string;
      }

      const loadedItems: Country[] = [
        { code: 'ca', label: 'Canada' },
        { code: 'us', label: 'United States' },
      ];

      const compare = vi.fn((item: Country, val: Country) => {
        if (item == null || val == null) {
          throw new Error('Compared against undefined');
        }
        return item.code === val.code;
      });

      const handleInputValueChange = vi.fn();
      const handleValueChange = vi.fn();

      const { rerender } = render(RootFormFieldHost, {
        props: {
          scenario: 'eq-async-no-undefined',
          items: undefined,
          value: loadedItems[0],
          inputValue: '',
          onInputValueChange: handleInputValueChange,
          onValueChange: handleValueChange,
          isItemEqualToValue: compare,
        },
      });

      const input = screen.getByRole('combobox');
      await user.click(input);

      await rerender({
        scenario: 'eq-async-no-undefined',
        items: loadedItems,
        value: loadedItems[0],
        inputValue: '',
        onInputValueChange: handleInputValueChange,
        onValueChange: handleValueChange,
        isItemEqualToValue: compare,
      });

      const canada = await screen.findByRole('option', { name: 'Canada' });
      fireEvent.mouseMove(canada, { pointerType: 'mouse' });
      await waitFor(() => expect(canada).toHaveAttribute('data-highlighted'));
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'United States' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      expect(compare.mock.calls.length).toBeGreaterThan(0);
      compare.mock.calls.forEach((call) => {
        expect(call[0]).not.toBe(null);
        expect(call[0]).not.toBe(undefined);
        expect(call[1]).not.toBe(null);
        expect(call[1]).not.toBe(undefined);
      });
    });

    it('keeps showing items after selecting in controlled input-inside-popup async load flow', async () => {
      const user = userEvent.setup();
      interface Country {
        code: string;
        label: string;
      }

      const loadedItems: Country[] = [
        { code: 'ca', label: 'Canada' },
        { code: 'us', label: 'United States' },
      ];

      const { rerender } = render(RootFormFieldHost, {
        props: { scenario: 'eq-async-controlled-popup', countries: undefined },
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      await rerender({ scenario: 'eq-async-controlled-popup', countries: loadedItems });

      const canada = await screen.findByRole('option', { name: 'Canada' });
      fireEvent.mouseMove(canada, { pointerType: 'mouse' });
      await waitFor(() => expect(canada).toHaveAttribute('data-highlighted'));

      await user.click(canada);
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      await user.click(trigger);

      await screen.findByRole('option', { name: 'Canada' });
      expect(screen.getByRole('option', { name: 'United States' })).toBeInTheDocument();
    });
  });

  describe('prop: highlightItemOnHover', () => {
    it('highlights an item on mouse move by default', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, {
        props: { scenario: 'hover-highlight', highlightItemOnHover: true },
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);

      const banana = screen.getByRole('option', { name: 'banana' });
      fireEvent.mouseMove(banana, { pointerType: 'mouse' });

      await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
      expect(input.getAttribute('aria-activedescendant')).toBe(banana.id);
    });

    it('does not highlight items from mouse movement when disabled', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, {
        props: { scenario: 'hover-highlight', highlightItemOnHover: false },
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);

      const banana = screen.getByRole('option', { name: 'banana' });
      fireEvent.mouseMove(banana, { pointerType: 'mouse' });

      await waitFor(() => expect(input).not.toHaveAttribute('aria-activedescendant'));
      expect(banana).not.toHaveAttribute('data-highlighted');
    });
  });

  describe('prop: loopFocus', () => {
    it('loops focus from last to first item with ArrowDown by default', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'loop-focus', loopFocus: true } });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      flushSync(() => input.focus());

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const options = screen.getAllByRole('option');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[2]!.id);
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
      });
    });

    it('loops focus from first to last item with ArrowUp by default', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'loop-focus', loopFocus: true } });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      flushSync(() => input.focus());

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const options = screen.getAllByRole('option');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
      });

      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[2]!.id);
      });
    });

    it('does not loop focus from last to first with ArrowDown when loopFocus={false}', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'loop-focus', loopFocus: false } });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      flushSync(() => input.focus());

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const options = screen.getAllByRole('option');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[2]!.id);
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[2]!.id);
      });
    });

    it('does not loop focus from first to last with ArrowUp when loopFocus={false}', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'loop-focus', loopFocus: false } });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      flushSync(() => input.focus());

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const options = screen.getAllByRole('option');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
      });

      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
      });
    });
  });

  describe('coverage edge cases', () => {
    it('allows an attempted open to be canceled', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn((_open: boolean, details: any) => {
        details.cancel();
      });

      render(RootFormFieldHost, { props: { scenario: 'cov-cancel-open', onOpenChange } });

      await user.click(screen.getByRole('combobox'));

      expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('handles closing after a changed query is cleared', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'cov-close-after-clear' } });

      const input = screen.getByRole('combobox');
      await user.type(input, 'a');
      await user.clear(input);
      await user.keyboard('{Escape}');

      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('clears a multiple inline query on close', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'cov-multi-inline-clear' } });

      const input = screen.getByTestId('inline-input');
      await user.type(input, 'a');
      fireEvent.click(screen.getByText('Toggle'));

      expect(input).toHaveValue('');
    });

    it('normalizes a controlled null value when selecting in multiple mode', () => {
      const onValueChange = vi.fn();
      render(RootFormFieldHost, { props: { scenario: 'cov-multi-null-select', onValueChange } });

      fireEvent.click(screen.getByRole('option', { name: 'apple' }));

      expect(onValueChange).toHaveBeenCalledWith(['apple'], expect.anything());
    });

    it('normalizes a controlled null value while closed in multiple mode', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-multi-null-closed' } });

      expect(screen.getByTestId('selected-index')).toHaveTextContent('null');
    });

    it('does not seed an initial highlight for an unmatched inline value', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-inline-unmatched' } });

      expect(screen.getByTestId('selected-index')).toHaveTextContent('null');
    });

    it('seeds the initial highlight for a matched inline value', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-inline-matched' } });

      expect(screen.getByTestId('selected-index')).toHaveTextContent('0');
    });

    it('restores the first highlight after an always-highlighted query becomes empty', async () => {
      const user = userEvent.setup();
      render(RootFormFieldHost, { props: { scenario: 'cov-autocomplete-always-clear' } });

      const input = screen.getByRole('combobox');
      await user.type(input, 'z');
      expect(screen.queryByRole('option')).toBe(null);

      await user.clear(input);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute('data-highlighted');
      });
    });

    it('omits groups with no matching items', async () => {
      const user = userEvent.setup();
      const items = [
        { value: 'fruit', items: ['apple'] },
        { value: 'vegetables', items: ['broccoli'] },
      ];
      render(RootFormFieldHost, { props: { scenario: 'cov-omit-empty-groups', items } });

      await user.type(screen.getByRole('combobox'), 'app');

      expect(screen.getByText('fruit')).not.toBe(null);
      expect(screen.queryByText('vegetables')).toBe(null);
    });

    it('exposes an unmount action that is ignored while open', () => {
      let actions: { close: () => void; unmount: () => void } | undefined;
      const onOpenChangeComplete = vi.fn();

      render(RootFormFieldHost, {
        props: {
          scenario: 'cov-unmount-ignored-open',
          onOpenChangeComplete,
          onCaptureActions: (a: { close: () => void; unmount: () => void } | undefined) => {
            if (a) {
              actions = a;
            }
          },
        },
      });

      flushSync(() => actions?.unmount());

      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    });

    it('moves focus from the hidden control to an external input', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-hidden-focus-external' } });
      const visibleInput = screen.getByTestId('visible-input');
      const hiddenInput = getHiddenControl();

      fireEvent.focus(hiddenInput);

      expect(visibleInput).toHaveFocus();
    });

    it('falls back to the trigger when the hidden control is focused', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-hidden-focus-trigger' } });
      const hiddenInput = getHiddenControl();

      fireEvent.focus(hiddenInput);

      expect(screen.getByTestId('trigger')).toHaveFocus();
    });

    it('falls back to the trigger after an external input unmounts', async () => {
      const { rerender } = render(RootFormFieldHost, {
        props: { scenario: 'cov-hidden-focus-unmount-input', showInput: true },
      });
      await rerender({ scenario: 'cov-hidden-focus-unmount-input', showInput: false });

      fireEvent.focus(getHiddenControl());

      expect(screen.getByTestId('trigger')).toHaveFocus();
    });

    it('moves hidden-control focus to the trigger when the input is inside the popup', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-hidden-focus-popup-input' } });

      fireEvent.focus(getHiddenControl());

      expect(screen.getByTestId('trigger')).toHaveFocus();
    });

    it('safely handles hidden-control focus without a visible control', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-hidden-focus-no-control' } });
      const hiddenInput = getHiddenControl();

      fireEvent.focus(hiddenInput);

      expect(document.body).toHaveFocus();
    });

    it('ignores scalar browser autofill in multiple mode', async () => {
      const onValueChange = vi.fn();
      render(RootFormFieldHost, {
        props: { scenario: 'cov-autofill-multi-ignored', onValueChange },
      });
      const hiddenInput = getHiddenControl();

      fireEvent.change(hiddenInput, { target: { value: 'apple' } });
      await flushMicrotasks();

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('ignores unmatched browser autofill in single mode', async () => {
      const onValueChange = vi.fn();
      render(RootFormFieldHost, {
        props: { scenario: 'cov-autofill-single-unmatched', onValueChange },
      });
      const hiddenInput = screen
        .getAllByDisplayValue('')
        .find((element) => element.getAttribute('name') === 'fruit')!;

      fireEvent.change(hiddenInput, { target: { value: 'orange' } });
      await flushMicrotasks();

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not request form submission when no form owns the autocomplete', () => {
      render(RootFormFieldHost, { props: { scenario: 'cov-autocomplete-no-form' } });

      fireEvent.click(screen.getByRole('option', { name: 'apple' }));
      expect(screen.getByRole('combobox')).toHaveValue('apple');
    });

    it('does not request form submission when requestSubmit is unavailable', () => {
      let uncaughtError: unknown = null;
      const onError = (event: ErrorEvent) => {
        event.preventDefault();
        uncaughtError = event.error;
      };
      window.addEventListener('error', onError);
      try {
        render(RootFormFieldHost, { props: { scenario: 'cov-autocomplete-no-requestSubmit' } });
        const form = screen.getByRole('form', { name: 'search' });
        Object.defineProperty(form, 'requestSubmit', { configurable: true, value: undefined });

        fireEvent.click(screen.getByRole('option', { name: 'apple' }));
        if (uncaughtError) {
          throw uncaughtError;
        }
        expect(screen.getByRole('combobox')).toHaveValue('apple');
      } finally {
        window.removeEventListener('error', onError);
      }
    });

    it('validates the autocomplete input when focus leaves its popup', async () => {
      const user = userEvent.setup();
      const validate = vi.fn();
      render(RootFormFieldHost, {
        props: { scenario: 'cov-autocomplete-popup-blur-validate', validate },
      });

      await user.click(document.body);

      await waitFor(() => {
        expect(validate).toHaveBeenCalledWith('query', expect.anything());
      });
    });
  });

  describe('within Composite', () => {
    it('should navigate between combobox and composite items', async () => {
      const user = userEvent.setup();
      render(CompositeComboboxHost);

      const input = screen.getByRole('combobox');
      await user.click(input);

      await user.keyboard('{ArrowLeft}');
      const button2 = screen.getByRole('button', { name: 'Item 2' });
      expect(button2).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(input).toHaveFocus();
    });
  });
});
