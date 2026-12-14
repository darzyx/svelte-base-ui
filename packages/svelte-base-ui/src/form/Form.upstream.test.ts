import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Form } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import FormUpstreamHost from './__fixtures__/FormUpstreamHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('<Form /> (upstream)', () => {
  describeConformance(Form, () => ({
    refInstanceof: window.HTMLFormElement,
    renderTag: 'form',
  }));

  it('does not submit if there are errors', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((_event: SubmitEvent) => {});

    render(FormUpstreamHost, { scenario: 'no-submit-errors', onSubmit });

    const submit = screen.getByRole('button');
    await user.click(submit);

    expect(screen.getByTestId('error')).toBeInTheDocument();
    expect(onSubmit.mock.calls.length > 0).toBe(false);
  });

  it('blocks submit and focuses the first invalid field across custom and native validation', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn((_values: Record<string, any>) => {});
    const select = vi.spyOn(HTMLInputElement.prototype, 'select');

    try {
      render(FormUpstreamHost, {
        scenario: 'focus-first-invalid-custom-native',
        onFormSubmit,
      });

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(screen.getByTestId('custom')).toHaveFocus();
      expect(select).toHaveBeenCalledTimes(1);
    } finally {
      select.mockRestore();
    }
  });

  it('keeps focusing the first invalid field after a control value changes', async () => {
    const user = userEvent.setup();
    render(FormUpstreamHost, { scenario: 'keep-focus-after-change' });

    const checkboxA = screen.getByTestId('a');
    const submit = screen.getByRole('button', { name: 'Submit' });

    await user.click(submit);
    expect(checkboxA).toHaveFocus();

    // Toggling the checkbox updates its field control registration.
    await user.click(checkboxA);
    await user.click(checkboxA);

    await user.click(submit);
    expect(checkboxA).toHaveFocus();
  });

  it('keeps the registration-order focus fallback stable across disconnected trees', async () => {
    const firstHost = document.createElement('div');
    const secondHost = document.createElement('div');
    const firstContainer = document.createElement('div');
    const secondContainer = document.createElement('div');
    const firstRoot = firstHost.attachShadow({ mode: 'open' });
    const secondRoot = secondHost.attachShadow({ mode: 'open' });
    firstRoot.append(firstContainer);
    secondRoot.append(secondContainer);
    document.body.append(firstHost, secondHost);

    try {
      const { unmount } = render(FormUpstreamHost, {
        scenario: 'disconnected-trees',
        firstContainer,
        secondContainer,
      });

      try {
        const checkboxA = within(firstContainer).getByTestId('a');
        const submit = screen.getByRole('button', { name: 'Submit' });
        const form = submit.closest('form');
        if (!form) {
          throw new Error('Expected submit button to be inside a form');
        }

        await fireEvent.submit(form);
        expect(firstRoot.activeElement).toBe(checkboxA);

        await fireEvent.click(checkboxA);
        await fireEvent.click(checkboxA);
        await fireEvent.submit(form);

        expect(firstRoot.activeElement).toBe(checkboxA);
      } finally {
        unmount();
      }
    } finally {
      firstHost.remove();
      secondHost.remove();
    }
  });

  it('focuses the first invalid field in document order when keyed fields are reordered', async () => {
    const user = userEvent.setup();
    render(FormUpstreamHost, { scenario: 'reordered-keyed-fields' });

    await user.click(screen.getByRole('button', { name: 'Reorder' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByTestId('b')).toHaveFocus();
  });

  it('submits when a valid async validator is pending', async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });
    const validate = vi.fn((_value: unknown) => new Promise<null>(() => {}));

    render(FormUpstreamHost, { scenario: 'pending-async-submit', onSubmit, validate });

    await fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(validate).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('re-runs an onBlur cross-field validator on submit', async () => {
    const onFormSubmit = vi.fn((_values: Record<string, any>) => {});
    const validate = vi.fn((value: unknown, formValues?: Record<string, any>) =>
      value !== formValues?.password ? 'Passwords do not match' : null,
    );

    render(FormUpstreamHost, {
      scenario: 'onblur-cross-field-submit',
      onFormSubmit,
      validate,
    });

    const password = screen.getByTestId('password');
    const confirm = screen.getByTestId('confirm');

    await fireEvent.input(password, { target: { value: 'secret' } });
    await fireEvent.input(confirm, { target: { value: 'typo' } });
    await fireEvent.blur(confirm);

    expect(validate).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('confirm-error')).toHaveTextContent('Passwords do not match');

    await fireEvent.input(password, { target: { value: 'typo' } });
    await fireEvent.blur(password);

    await fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(validate).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('confirm-error')).toBe(null);
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it('retires a stale async validation result on the next submit', async () => {
    const onFormSubmit = vi.fn((_values: Record<string, any>) => {});
    const validate = vi.fn((value: unknown) =>
      Promise.resolve(value === 'bad' ? 'async error' : null),
    );

    render(FormUpstreamHost, {
      scenario: 'retire-stale-async-submit',
      onFormSubmit,
      validate,
    });

    const control = screen.getByTestId('control');
    const submit = screen.getByRole('button', { name: 'Submit' });

    await fireEvent.click(submit);

    expect(onFormSubmit).toHaveBeenCalledTimes(1);

    await flushMicrotasks();

    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('async error');
    });

    await fireEvent.input(control, { target: { value: 'good' } });
    await fireEvent.click(submit);

    expect(onFormSubmit).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('error')).toBe(null);

    await flushMicrotasks();
  });

  it.each([{ validationMode: 'onBlur' as const }, { validationMode: 'onChange' as const }])(
    'blocks submission on a resolved async error in $validationMode mode',
    async ({ validationMode }) => {
      const onFormSubmit = vi.fn((_values: Record<string, any>) => {});
      const validate = vi.fn((value: unknown) =>
        Promise.resolve(value === 'taken' ? 'Username is taken' : null),
      );

      render(FormUpstreamHost, {
        scenario: 'block-resolved-async',
        validationMode,
        onFormSubmit,
        validate,
      });

      const control = screen.getByTestId('control');

      await fireEvent.input(control, { target: { value: 'taken' } });
      await fireEvent.blur(control);
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
      });

      await fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');

      await flushMicrotasks();
    },
  );

  it('does not submit if an unnamed registered field control is invalid', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    render(FormUpstreamHost, { scenario: 'unnamed-invalid', onSubmit });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('switch')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('error')).toBeInTheDocument();
  });

  it('clears invalid state for an unnamed registered field control on change', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    render(FormUpstreamHost, { scenario: 'unnamed-invalid', onSubmit });

    const submit = screen.getByRole('button', { name: 'Submit' });
    const switchControl = screen.getByRole('switch');

    await user.click(submit);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(switchControl).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('error')).toBeInTheDocument();

    await user.click(switchControl);

    expect(switchControl).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByTestId('error')).toBe(null);

    await user.click(submit);

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('keeps same-name field validity scoped on submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    render(FormUpstreamHost, { scenario: 'same-name-scoped', onSubmit });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId('first')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('first-error')).toBeInTheDocument();
    expect(screen.getByTestId('second')).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByTestId('second-error')).toBe(null);
  });

  it('removes the previous registered field id when another control takes over', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    render(FormUpstreamHost, { scenario: 'control-takeover', onSubmit });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('error')).toBe(null);
    expect(screen.getByTestId('first')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByTestId('second')).not.toHaveAttribute('aria-invalid');
  });

  it('unmounted fields should be removed from the form', async () => {
    const user = userEvent.setup();
    const submitSpy = vi.fn((event: SubmitEvent) => event.preventDefault());

    render(FormUpstreamHost, { scenario: 'unmounted-field', onSubmit: submitSpy });

    const submit = screen.getByText('Submit');

    await user.click(submit);
    expect(submitSpy.mock.calls.length).toBe(0);
    expect(screen.getByTestId('email')).toHaveAttribute('aria-invalid', 'true');

    await user.click(screen.getByRole('checkbox'));
    await user.click(submit);
    expect(submitSpy.mock.calls.length).toBe(1);
  });

  it('excludes disabled fieldset fields from validation and onFormSubmit values', async () => {
    const handleSubmit = vi.fn((_values: Record<string, any>) => {});

    render(FormUpstreamHost, { scenario: 'disabled-fieldset', onFormSubmit: handleSubmit });

    await fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit.mock.lastCall?.[0]).toEqual({ enabled: 'sent' });
    expect(screen.getByTestId('disabled')).not.toHaveAttribute('aria-invalid');
  });

  it('clears invalid UI when a fieldset field becomes disabled', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn((_values: Record<string, any>) => {});

    render(FormUpstreamHost, {
      scenario: 'fieldset-becomes-disabled',
      onFormSubmit: handleSubmit,
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('error')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Disable' }));

    expect(screen.getByTestId('control')).toBeDisabled();
    expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByTestId('error')).toBe(null);

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

    await user.click(screen.getByRole('button', { name: 'Enable' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('error')).toBeInTheDocument();
  });

  it('clears invalid attributes when a field control becomes disabled', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn((_values: Record<string, any>) => {});

    render(FormUpstreamHost, {
      scenario: 'control-becomes-disabled',
      onFormSubmit: handleSubmit,
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

    await user.click(screen.getByRole('button', { name: 'Disable' }));

    expect(screen.getByTestId('control')).toBeDisabled();
    expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
  });

  it('re-registers field controls when they become enabled again', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn((_values: Record<string, any>) => {});

    render(FormUpstreamHost, {
      scenario: 'control-reenabled',
      onFormSubmit: handleSubmit,
    });
    const submit = screen.getByRole('button', { name: 'Submit' });

    await user.click(submit);

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

    await user.click(screen.getByRole('button', { name: 'Disable' }));
    await user.click(submit);

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

    await user.click(screen.getByRole('button', { name: 'Enable' }));
    await user.click(submit);

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

    await user.type(screen.getByTestId('control'), 'sent');
    await user.click(submit);

    expect(handleSubmit).toHaveBeenCalledTimes(2);
    expect(handleSubmit.mock.lastCall?.[0]).toEqual({ control: 'sent' });
  });

  describe('prop: errors', () => {
    it('should mark <Field.Control> as invalid and populate <Field.Error>', () => {
      render(FormUpstreamHost, { scenario: 'errors-invalid' });

      expect(screen.getByTestId('error')).toHaveTextContent('bar');
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    });

    it('should not mark <Field.Control> as invalid if no error is provided', () => {
      render(FormUpstreamHost, { scenario: 'errors-none' });

      expect(screen.queryByTestId('error')).toBe(null);
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    });

    it('focuses asynchronously replaced external errors and clears only the changed own property', async () => {
      const user = userEvent.setup();
      render(FormUpstreamHost, { scenario: 'errors-async-replace' });

      await user.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() => expect(screen.getByTestId('first')).toHaveFocus());
      expect(screen.getByTestId('first-error')).toHaveTextContent('First error');
      expect(screen.getByTestId('second-error')).toHaveTextContent('Second error');

      await user.type(screen.getByTestId('first'), 'a');

      expect(screen.queryByTestId('first-error')).toBe(null);
      expect(screen.getByTestId('second-error')).toHaveTextContent('Second error');
    });

    it('focuses the first invalid field only on submit', async () => {
      const user = userEvent.setup();
      render(FormUpstreamHost, { scenario: 'errors-app' });

      const submit = screen.getByRole('button');
      const name = screen.getByTestId('name');
      const age = screen.getByTestId('age');

      await user.click(submit);
      expect(name).toHaveFocus();

      await fireEvent.input(name, { target: { value: 'John' } });
      expect(age).not.toHaveFocus();

      await user.click(submit);
      expect(age).toHaveFocus();

      await fireEvent.input(age, { target: { value: '42' } });

      await user.click(submit);
      expect(age).not.toHaveFocus();
    });

    it('does not swap focus immediately on change after two submissions', async () => {
      const user = userEvent.setup();
      render(FormUpstreamHost, { scenario: 'errors-app' });

      const submit = screen.getByRole('button');
      const name = screen.getByTestId('name');
      const age = screen.getByTestId('age');

      await user.click(submit);
      expect(name).toHaveFocus();

      await user.click(submit);

      await fireEvent.input(name, { target: { value: 'John' } });
      expect(age).not.toHaveFocus();
    });

    it('removes errors upon change', async () => {
      render(FormUpstreamHost, { scenario: 'errors-app' });

      const name = screen.getByTestId('name');
      const age = screen.getByTestId('age');

      await fireEvent.click(screen.getByText('Submit'));

      expect(screen.queryByTestId('name-error')).not.toBe(null);
      expect(screen.queryByTestId('age-error')).not.toBe(null);

      await fireEvent.input(name, { target: { value: 'John' } });
      await fireEvent.input(age, { target: { value: '42' } });
      expect(screen.queryByTestId('name-error')).toBe(null);
      expect(screen.queryByTestId('age-error')).toBe(null);
    });

    it('runs field validation on first change after Form error is set', async () => {
      const user = userEvent.setup();
      const validateSpy = vi.fn((value: unknown) => {
        if (value === 'abcd') {
          return 'field error';
        }
        return null;
      });

      render(FormUpstreamHost, {
        scenario: 'errors-first-change-validate',
        validate: validateSpy,
      });

      const input = screen.getByTestId('name');
      await user.click(input);
      await user.keyboard('abcde');
      await user.click(screen.getByRole('button', { name: 'Submit' }));
      expect(screen.queryByTestId('name-error')).not.toBe(null);
      expect(screen.getByTestId('name-error')).toHaveTextContent('submit error');

      validateSpy.mockClear();

      await user.click(input);
      // value changes from 'abcde' to 'abcd'
      await user.keyboard('{Backspace}');
      expect(validateSpy.mock.calls.length).toBe(1);
      expect(screen.queryByTestId('name-error')).not.toBe(null);
      expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
    });

    it('runs field validation on change when invalid prop is true and validationMode is onChange', async () => {
      const user = userEvent.setup();
      const validateSpy = vi.fn((_value: unknown) => 'field error');

      render(FormUpstreamHost, {
        scenario: 'errors-invalid-prop-onchange',
        validate: validateSpy,
      });

      const input = screen.getByTestId('name');
      expect(screen.getByTestId('name-error')).toHaveTextContent('server error');

      await user.click(input);
      await user.keyboard('a');

      expect(validateSpy.mock.calls.length).toBe(1);
      expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('does not run field validation on change for onBlur mode when invalid prop is true', async () => {
      const user = userEvent.setup();
      const validateSpy = vi.fn((_value: unknown) => 'field error');

      render(FormUpstreamHost, {
        scenario: 'errors-invalid-prop-onblur',
        validate: validateSpy,
      });

      const input = screen.getByTestId('name');
      expect(screen.getByTestId('name-error')).toHaveTextContent('server error');

      await user.click(input);
      await user.keyboard('a');
      expect(validateSpy.mock.calls.length).toBe(0);
      expect(screen.queryByTestId('name-error')).toBe(null);

      await user.tab();
      expect(validateSpy.mock.calls.length).toBe(1);
      expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
    });

    it('removes errors for every field that changes within a single commit', async () => {
      render(FormUpstreamHost, { scenario: 'errors-multi-commit' });

      expect(screen.queryByTestId('a-error')).not.toBe(null);
      expect(screen.queryByTestId('b-error')).not.toBe(null);
      expect(screen.queryByTestId('c-error')).not.toBe(null);

      await fireEvent.click(screen.getByText('Change both'));

      expect(screen.queryByTestId('a-error')).toBe(null);
      expect(screen.queryByTestId('b-error')).toBe(null);
      expect(screen.queryByTestId('c-error')).not.toBe(null);
    });
  });

  describe('prop: onFormSubmit', () => {
    it('runs when the form is submitted', async () => {
      const submitSpy = vi.fn((formValues: Record<string, any>, eventDetails: any) => ({
        formValues,
        eventDetails,
      }));

      render(FormUpstreamHost, {
        scenario: 'onformsubmit-valid',
        onFormSubmit: submitSpy,
      });

      await fireEvent.click(screen.getByText('submit'));

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value.formValues).toEqual({
        username: 'alice132',
        quantity: 5,
      });
      expect(submitSpy.mock.results.at(-1)?.value.eventDetails.event.defaultPrevented).toBe(true);
    });

    it('does not run when the form is invalid', async () => {
      const submitSpy = vi.fn((_values: Record<string, any>) => {});

      render(FormUpstreamHost, {
        scenario: 'onformsubmit-invalid',
        onFormSubmit: submitSpy,
      });

      expect(screen.queryByTestId('error')).toBe(null);
      await fireEvent.click(screen.getByText('submit'));
      expect(submitSpy.mock.calls.length).toBe(0);
      expect(screen.queryByTestId('error')).not.toBe(null);
    });
  });

  it('does not submit when invalid prop remains true even if validate returns null', async () => {
    const user = userEvent.setup();
    const submitSpy = vi.fn((_event: SubmitEvent) => {});
    const validateSpy = vi.fn((_value: unknown) => null);

    render(FormUpstreamHost, {
      scenario: 'invalid-prop-blocks-submit',
      onSubmit: submitSpy,
      validate: validateSpy,
    });

    const input = screen.getByTestId('name');
    await user.click(input);
    await user.keyboard('o');

    expect(validateSpy.mock.calls.length).toBe(1);

    await user.click(screen.getByText('submit'));

    expect(submitSpy.mock.calls.length).toBe(0);
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  describe('prop: noValidate', () => {
    it('should disable native validation if set to true (default)', () => {
      render(FormUpstreamHost, { scenario: 'novalidate-default' });
      expect(screen.getByTestId('form')).toHaveAttribute('novalidate');
    });

    it('should enable native validation if set to false', () => {
      render(FormUpstreamHost, { scenario: 'novalidate-false' });
      expect(screen.getByTestId('form')).not.toHaveAttribute('novalidate');
    });
  });

  describe('imperative validate (bind:this)', () => {
    it('validates the form when the `validate` method is called', async () => {
      const user = userEvent.setup();
      render(FormUpstreamHost, { scenario: 'actions-validate-all' });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByText('validate'));

      expect(screen.queryAllByTestId('error').length).toBe(2);
    });

    it('validates a field when the `validate` method is called with the field name', async () => {
      const user = userEvent.setup();
      render(FormUpstreamHost, { scenario: 'actions-validate-one' });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByText('validate'));

      expect(screen.queryByTestId('error')).toHaveTextContent('number field error');
    });

    it('targets only the current registration after name, id, and control replacement', async () => {
      const user = userEvent.setup();
      const initialValidate = vi.fn(() => null);
      const renamedValidate = vi.fn(() => null);
      const replacementValidate = vi.fn(() => null);

      render(FormUpstreamHost, {
        scenario: 'actions-replace-registration',
        initialValidate,
        renamedValidate,
        replacementValidate,
      });

      await user.click(screen.getByRole('button', { name: 'Rename' }));
      await user.click(screen.getByRole('button', { name: 'Validate initial' }));
      await user.click(screen.getByRole('button', { name: 'Validate current' }));

      expect(initialValidate).not.toHaveBeenCalled();
      expect(renamedValidate).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole('button', { name: 'Unmount' }));
      await user.click(screen.getByRole('button', { name: 'Validate current' }));
      expect(renamedValidate).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole('button', { name: 'Replace' }));
      await user.click(screen.getByRole('button', { name: 'Validate current' }));

      expect(replacementValidate).toHaveBeenCalledTimes(1);
    });
  });
});
