import { expect, describe, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { NumberFieldRootProps } from '../types.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';
import NumberFieldFormOwnershipHost from '../__fixtures__/NumberFieldFormOwnershipHost.svelte';

function renderFullNumberField(
  rootProps: Omit<NumberFieldRootProps, 'children'> = {},
  extra: Record<string, any> = {},
) {
  return render(NumberFieldTestHost, {
    withGroup: true,
    withInput: true,
    withIncrement: true,
    withDecrement: true,
    withScrubArea: true,
    rootProps,
    ...extra,
  });
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('<NumberField /> (browser)', () => {
  it('blocks submission when step mismatch occurs with default step', async () => {
    const screen = await render(NumberFieldTestHost, {
      withNativeForm: true,
      nativeFormTestId: 'form',
      withGroup: true,
      withSubmitButton: true,
      rootProps: { name: 'quantity', min: 0 },
    });

    const input = screen.getByRole('textbox').element() as HTMLInputElement;
    setInputValue(input, '0.11');
    await Promise.resolve();

    const hiddenInput = document.querySelector(
      'input[type="number"][name="quantity"]',
    ) as HTMLInputElement;
    expect(hiddenInput).not.toBe(null);
    expect(hiddenInput.validity.stepMismatch).toBe(true);

    const form = screen.getByTestId('form').element() as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
  });

  describe('prop: largeStep', () => {
    it('should increment the value by the default `largeStep` prop of 10 while holding the shift key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 5 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const inc = screen.getByLabelText('Increase').element() as HTMLElement;
      inc.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, shiftKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe('15');
    });

    it('should decrement the value by the default `largeStep` prop of 10 while holding the shift key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 6 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const dec = screen.getByLabelText('Decrease').element() as HTMLElement;
      dec.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, shiftKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe('-4');
    });

    it('should use explicit `largeStep` value if provided while holding the shift key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 5, largeStep: 5 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const inc = screen.getByLabelText('Increase').element() as HTMLElement;
      inc.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, shiftKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe('10');
    });

    it('should not use the `largeStep` prop if no longer holding the shift key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 5, largeStep: 5 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const inc = screen.getByLabelText('Increase').element() as HTMLElement;
      inc.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, shiftKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe('10');
      input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, shiftKey: true }));
      inc.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, shiftKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe('15');
    });
  });

  describe('prop: smallStep', () => {
    it('should increment the value by the default `smallStep` prop of 0.1 while holding the alt key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 5 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const inc = screen.getByLabelText('Increase').element() as HTMLElement;
      inc.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, altKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe((5.1).toLocaleString());
    });

    it('should decrement the value by the default `smallStep` prop of 0.1 while holding the alt key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 6 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const dec = screen.getByLabelText('Decrease').element() as HTMLElement;
      dec.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, altKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe((5.9).toLocaleString());
    });

    it('should use explicit `smallStep` value if provided while holding the alt key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 5, smallStep: 0.5 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const inc = screen.getByLabelText('Increase').element() as HTMLElement;
      document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, altKey: true }));
      inc.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, altKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe((5.5).toLocaleString());
    });

    it('should not use the `smallStep` prop if no longer holding the alt key', async () => {
      const screen = await renderFullNumberField({ defaultValue: 5, smallStep: 0.5 });
      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const button = screen.getByLabelText('Increase').element() as HTMLElement;
      button.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, altKey: true }),
      );
      await Promise.resolve();
      expect(input.value).toBe((5.5).toLocaleString());
      input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, altKey: false }));
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      await Promise.resolve();
      expect(input.value).toBe((6.5).toLocaleString());
    });
  });

  describe('Form', () => {
    it('should include the input value in the form submission', async () => {
      let fieldValue = '';

      const screen = await render(NumberFieldTestHost, {
        withForm: true,
        formProps: {
          onsubmit: (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            fieldValue = formData.get('test') as string;
          },
        },
        withField: true,
        fieldProps: { name: 'test' },
        rootProps: { defaultValue: undefined },
        withSubmitButton: true,
        submitLabel: 'Submit',
      });

      const submitButton = screen.getByText('Submit').element() as HTMLButtonElement;
      submitButton.click();
      expect(fieldValue).toBe('');

      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      setInputValue(input, '50');
      await Promise.resolve();
      submitButton.click();
      expect(fieldValue).toBe('50');
    });

    it('should not include formatting in the submitted value', async () => {
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      };

      let fieldValue = '';

      const screen = await render(NumberFieldTestHost, {
        withForm: true,
        formProps: {
          onsubmit: (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            fieldValue = formData.get('test') as string;
          },
        },
        withField: true,
        fieldProps: { name: 'test' },
        rootProps: { defaultValue: 54.5, format, locale: 'de-DE' },
        withSubmitButton: true,
        submitLabel: 'Submit',
      });

      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      const expectedValue = new Intl.NumberFormat('de-DE', format).format(54.5);
      expect(input.value).toBe(expectedValue);

      const submitButton = screen.getByText('Submit').element() as HTMLButtonElement;
      submitButton.click();

      expect(fieldValue).toBe('54.5');
    });

    it('submits to an external form when `form` is provided', async () => {
      let fieldValue = '';

      const screen = await render(NumberFieldTestHost, {
        externalFormId: 'external-form',
        onNativeFormSubmit: (event: SubmitEvent) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget as HTMLFormElement);
          fieldValue = formData.get('test') as string;
        },
        rootProps: { name: 'test', form: 'external-form', defaultValue: 54.5 },
        submitLabel: 'Submit',
      });

      const submitButton = screen.getByText('Submit').element() as HTMLButtonElement;
      submitButton.click();

      expect(fieldValue).toBe('54.5');
    });

    it('only validates the form specified by `form`', async () => {
      const onParentSubmit = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
      });
      const onExternalSubmit = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        return new FormData(event.currentTarget as HTMLFormElement).getAll('quantity');
      });

      const screen = await render(NumberFieldFormOwnershipHost, {
        scenario: 'validate-external',
        onParentSubmit,
        onExternalSubmit,
      });

      await screen.getByRole('button', { name: 'Submit parent' }).click();
      expect(onParentSubmit).toHaveBeenCalledOnce();

      await screen.getByRole('button', { name: 'Submit external' }).click();
      expect(onExternalSubmit).not.toHaveBeenCalled();

      const input = screen.getByRole('textbox').element() as HTMLInputElement;
      setInputValue(input, '12');
      await Promise.resolve();

      await screen.getByRole('button', { name: 'Submit external' }).click();
      expect(onExternalSubmit).toHaveBeenCalledOnce();
      expect(onExternalSubmit).toHaveReturnedWith(['12']);
    });
  });

  describe('pasting', () => {
    it('should allow pasting a valid number', async () => {
      const screen = await renderFullNumberField();
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/plain', '123');

      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dataTransfer,
      });
      input.dispatchEvent(pasteEvent);
      setInputValue(input, '123');
      await Promise.resolve();
      expect(input.value).toBe('123');
    });

    it('should not allow pasting an invalid number', async () => {
      const screen = await renderFullNumberField();
      const input = screen.getByRole('textbox').element() as HTMLInputElement;

      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/plain', 'abc');

      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dataTransfer,
      });
      input.dispatchEvent(pasteEvent);
      setInputValue(input, 'abc');
      await Promise.resolve();
      expect(input.value).toBe('');
      input.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
      await Promise.resolve();
      expect(input.value).toBe('');
    });
  });
});
