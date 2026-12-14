import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Field } from './index.js';
import { Fieldset } from '../fieldset/index.js';
import { Form } from '../form/index.js';
import { Input } from '../input/index.js';
import { describeConformance } from '../test/describeConformance.js';
import FormFieldHost from './__fixtures__/FormFieldHost.svelte';
import FieldDeepHost from './__fixtures__/FieldDeepHost.svelte';

describe('<Field />, <Fieldset />, <Form />, <Input />', () => {
  describeConformance(Field.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Fieldset.Root, () => ({
    refInstanceof: window.HTMLFieldSetElement,
    renderTag: 'fieldset',
  }));

  describeConformance(Form, () => ({
    refInstanceof: window.HTMLFormElement,
    renderTag: 'form',
  }));

  describeConformance(Input, () => ({
    refInstanceof: window.HTMLInputElement,
    renderTag: 'input',
  }));

  it('links Fieldset.Legend, Field.Label, Field.Description, and Input via ARIA IDs', () => {
    const { getByTestId } = render(FormFieldHost);

    const fieldset = getByTestId('fieldset');
    const legend = getByTestId('legend');
    const label = getByTestId('email-label');
    const input = getByTestId('email-input');
    const desc = getByTestId('email-desc');

    expect(fieldset).toHaveAttribute('aria-labelledby', legend.id);
    expect(label).toHaveAttribute('for', input.id);
    expect(input).toHaveAttribute('aria-describedby', desc.id);
    expect(input).toHaveAttribute('name', 'email');
  });

  it('validates on submit, focuses first invalid field, clears errors on input, and submits collected formValues', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();

    const { getByTestId, queryByTestId } = render(FormFieldHost, {
      onFormSubmit,
      validateEmail: (val: unknown) =>
        typeof val === 'string' && !val.includes('@') ? 'Invalid email' : null,
    });

    const emailInput = getByTestId('email-input');
    const switchEl = getByTestId('switch-input');

    // Submit empty form -> blocked, focuses email input, shows error
    await user.click(getByTestId('submit'));
    await tick();

    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(emailInput).toHaveFocus();
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(getByTestId('email-missing-err')).toHaveTextContent('Email is required');
    expect(getByTestId('switch-err')).toHaveTextContent('Must subscribe');

    // Type invalid email -> custom validation runs (onSubmit mode revalidates on change after first submit)
    await user.type(emailInput, 'notanemail');
    await tick();
    expect(getByTestId('email-err')).toHaveTextContent('Invalid email');

    // Fix email and toggle switch -> submit succeeds with formValues!
    await user.clear(emailInput);
    await user.type(emailInput, 'dev@example.com');
    await user.click(switchEl);
    await tick();

    expect(queryByTestId('email-err')).toBeNull();
    expect(queryByTestId('switch-err')).toBeNull();

    await user.click(getByTestId('submit'));
    await tick();

    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(onFormSubmit).toHaveBeenCalledWith(
      {
        email: 'dev@example.com',
        subscribe: true,
      },
      expect.objectContaining({ reason: 'none', event: expect.any(Event) }),
    );
  });

  it('displays external Form errors and clears them when the field changes', async () => {
    const user = userEvent.setup();
    const { getByTestId, queryByTestId } = render(FormFieldHost, {
      errors: { email: 'Already taken' },
    });

    expect(getByTestId('email-err')).toHaveTextContent('Already taken');
    expect(getByTestId('email-input')).toHaveAttribute('aria-invalid', 'true');

    await user.type(getByTestId('email-input'), 'a@b.com');
    await tick();
    expect(queryByTestId('email-err')).toBeNull();
  });

  it('propagates Fieldset disabled state to nested Fields and Inputs', () => {
    const { getByTestId } = render(FormFieldHost, { fieldsetDisabled: true });
    expect(getByTestId('fieldset')).toBeDisabled();
    expect(getByTestId('email-field')).toHaveAttribute('data-disabled', '');
    expect(getByTestId('email-input')).toBeDisabled();
  });

  it('supports imperative form.validate() via bind:this', async () => {
    let formInst: { validate: (name?: string) => void } | null = null;
    const { getByTestId } = render(FormFieldHost, {
      onFormInstance: (inst: { validate: (name?: string) => void } | null) => {
        formInst = inst;
      },
    });

    formInst!.validate('email');
    await tick();
    expect(getByTestId('email-input')).toHaveAttribute('aria-invalid', 'true');
  });

  it('tracks touched, dirty, filled, and focused data attributes', async () => {
    const { getByTestId } = render(FormFieldHost);
    const field = getByTestId('email-field');
    const input = getByTestId('email-input');

    await fireEvent.focus(input);
    expect(field).toHaveAttribute('data-focused', '');

    await fireEvent.input(input, { target: { value: 'hi' } });
    expect(field).toHaveAttribute('data-dirty', '');
    expect(field).toHaveAttribute('data-filled', '');

    await fireEvent.blur(input);
    expect(field).toHaveAttribute('data-touched', '');
    expect(field).not.toHaveAttribute('data-focused');
  });

  describe('deep behavioral parity', () => {
    it('supports Field.Label nativeLabel=false (non-label element focusing control on click)', async () => {
      const { getByTestId } = render(FieldDeepHost, { nativeLabel: false });
      const label = getByTestId('pw-label');
      const input = getByTestId('pw-input');

      expect(label.tagName).toBe('DIV');
      expect(input).toHaveAttribute('aria-labelledby', label.id);
      await fireEvent.click(label);
      expect(input).toHaveFocus();
    });

    it('merges user aria-describedby with Field.Description instead of overwriting it', () => {
      const { getByTestId } = render(FieldDeepHost, { userDescribedBy: 'custom-hint' });
      const input = getByTestId('pw-input');
      const desc = getByTestId('pw-desc');

      const describedBy = input.getAttribute('aria-describedby') ?? '';
      expect(describedBy).toContain('custom-hint');
      expect(describedBy).toContain(desc.id);
    });

    it('supports validationMode="onBlur", Field.Validity snippet, and Field.Item disabled inheritance', async () => {
      const { getByTestId, queryByTestId } = render(FieldDeepHost, {
        validationMode: 'onBlur',
        itemDisabled: true,
      });
      const input = getByTestId('pw-input') as HTMLInputElement;
      const itemCb = getByTestId('item-cb');

      expect(itemCb).toHaveAttribute('data-disabled', '');
      expect(queryByTestId('pw-err')).toBeNull();

      // Typing short value before blur does not validate yet in onBlur mode
      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'ab' } });
      expect(queryByTestId('pw-err')).toBeNull();

      // Blur triggers validation and updates Field.Validity
      await fireEvent.blur(input);
      await tick();
      expect(getByTestId('pw-err')).toBeInTheDocument();
      expect(getByTestId('pw-validity').textContent).toContain('false|');

      // Once invalid, subsequent input revalidates immediately
      await fireEvent.input(input, { target: { value: 'abcd' } });
      await tick();
      expect(queryByTestId('pw-err')).toBeNull();
      expect(getByTestId('pw-validity').textContent).toContain('true|');
    });

    it('supports validationMode="onChange" with validationDebounceTime', async () => {
      vi.useFakeTimers();
      try {
        const validatePassword = vi.fn((val: unknown) =>
          typeof val === 'string' && val === 'bad1' ? 'Too weak' : null,
        );
        const { getByTestId, queryByTestId } = render(FieldDeepHost, {
          validationMode: 'onChange',
          validationDebounceTime: 200,
          validatePassword,
        });
        const input = getByTestId('pw-input') as HTMLInputElement;

        await fireEvent.input(input, { target: { value: 'bad1' } });
        expect(queryByTestId('pw-err')).toBeNull();

        await vi.advanceTimersByTimeAsync(250);
        await tick();
        expect(getByTestId('pw-err')).toHaveTextContent('Too weak');
      } finally {
        vi.useRealTimers();
      }
    });

    it('passes formValues to cross-field validate() on submit and supports async validate() on blur', async () => {
      const onFormSubmit = vi.fn();
      const { getByTestId, queryByTestId, unmount } = render(FieldDeepHost, {
        validationMode: 'onSubmit',
        validateConfirm: (val: unknown, formValues: Record<string, unknown>) =>
          val !== formValues.password ? 'Passwords must match' : null,
        onFormSubmit,
      });

      const pw = getByTestId('pw-input') as HTMLInputElement;
      const confirm = getByTestId('confirm-input') as HTMLInputElement;

      await fireEvent.input(pw, { target: { value: 'secret' } });
      await fireEvent.input(confirm, { target: { value: 'other' } });
      await fireEvent.submit(getByTestId('deep-form'));
      await tick();

      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(getByTestId('confirm-err')).toHaveTextContent('Passwords must match');
      expect(confirm).toHaveFocus();

      await fireEvent.input(confirm, { target: { value: 'secret' } });
      await fireEvent.submit(getByTestId('deep-form'));
      await tick();

      expect(queryByTestId('confirm-err')).toBeNull();
      expect(onFormSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'secret', confirm: 'secret' }),
        expect.anything(),
      );
      unmount();

      // Async validate() on blur
      const asyncRender = render(FieldDeepHost, {
        validationMode: 'onBlur',
        validatePassword: async (val: unknown) => {
          await Promise.resolve();
          return val === 'taken' ? 'Password compromised' : null;
        },
      });
      const asyncPw = asyncRender.getByTestId('pw-input') as HTMLInputElement;
      await fireEvent.input(asyncPw, { target: { value: 'taken' } });
      await fireEvent.blur(asyncPw);
      await Promise.resolve();
      await tick();
      expect(asyncRender.getByTestId('pw-err')).toHaveTextContent('Password compromised');
    });
  });
});
