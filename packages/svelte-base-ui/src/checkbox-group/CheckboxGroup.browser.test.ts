import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CheckboxGroupUpstreamHost from './__fixtures__/CheckboxGroupUpstreamHost.svelte';

describe('<CheckboxGroup /> Form (browser)', () => {
  it('includes the checkbox group value in form submission', async () => {
    let submitted: FormDataEntryValue[] = [];
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-submission',
      onSubmit: (event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        submitted = formData.getAll('apple');
      },
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(submitted).toEqual(['fuji-apple', 'gala-apple']);
  });

  it('is validated as a group upon form submission', async () => {
    const validateSpy = vi.fn((_value: unknown) => null);
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-validate-group',
      validate: validateSpy,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(validateSpy.mock.calls.length).toBe(1);
    expect(validateSpy.mock.calls[0]![0]).toEqual(['fuji-apple', 'gala-apple']);
  });

  it('focuses the first checkbox when the field receives an error from Form', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-focus-first-error',
    });

    expect(document.querySelector('[data-testid="error"]')).toBeNull();
    await screen.getByRole('button', { name: 'Submit' }).click();

    const checkboxes = screen.getByRole('checkbox').all();
    const checkbox1 = checkboxes[0]!.element() as HTMLElement;
    expect(document.activeElement).toBe(checkbox1);
    expect(checkbox1.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('[data-testid="error"]')?.textContent).toContain('server error');
  });

  it('focuses the invalid checkbox when a later checkbox in the group fails validation', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-focus-later-invalid',
    });

    const checkboxes = screen.getByTestId('checkbox').all();
    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.querySelector('[data-testid="error"]')?.textContent).toContain('required');
    expect(document.activeElement).toBe(checkboxes[1]!.element());
  });

  it('ignores required checkboxes associated with a different form', async () => {
    const handleSubmit = vi.fn();
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-ignore-external-required',
      onFormSubmit: handleSubmit,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(handleSubmit).toHaveBeenCalledOnce();
  });

  it('stops validating a checkbox after it changes form owner', async () => {
    const handleSubmit = vi.fn();
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-owner-change',
      onFormSubmit: handleSubmit,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(handleSubmit).not.toHaveBeenCalled();

    await screen.getByRole('button', { name: 'Move' }).click();
    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(handleSubmit).toHaveBeenCalledOnce();
  });

  it('validates and focuses required portaled checkboxes within the form', async () => {
    const handleSubmit = vi.fn();
    const portalContainer = document.createElement('div');
    document.body.append(portalContainer);

    try {
      const screen = await render(CheckboxGroupUpstreamHost, {
        scenario: 'browser-form-portaled-required',
        portalTarget: portalContainer,
        onFormSubmit: handleSubmit,
      });

      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(handleSubmit).not.toHaveBeenCalled();
      const portaled = portalContainer.querySelector('[data-testid="portaled"]') as HTMLElement;
      expect(document.activeElement).toBe(portaled);

      await screen.getByTestId('portaled').click();
      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(handleSubmit).toHaveBeenCalledOnce();
    } finally {
      portalContainer.remove();
    }
  });

  it('ignores a checkbox portaled into another form without a form attribute', async () => {
    const handleSubmit = vi.fn();
    const externalForm = document.createElement('form');
    document.body.append(externalForm);

    try {
      const screen = await render(CheckboxGroupUpstreamHost, {
        scenario: 'browser-form-portaled-other-form',
        portalTarget: externalForm,
        onFormSubmit: handleSubmit,
      });

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(handleSubmit).toHaveBeenCalledOnce();
    } finally {
      externalForm.remove();
    }
  });

  it('skips a checkbox disabled by a fieldset when focusing Form errors', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-skip-fieldset-disabled',
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.activeElement).toBe(screen.getByTestId('enabled').element());
    expect(document.activeElement).not.toBe(screen.getByTestId('disabled').element());
  });

  it('focuses a remaining checkbox when Form errors unmount the first checkbox', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-unmount-first-on-error',
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.querySelector('[data-testid="first"]')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('second').element());
  });

  it('unblocks submission after every checkbox in the group unmounts', async () => {
    const handleSubmit = vi.fn();
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-unblock-all-unmounted',
      onFormSubmit: handleSubmit,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(handleSubmit).not.toHaveBeenCalled();

    await screen.getByRole('button', { name: 'Remove' }).click();
    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(handleSubmit).toHaveBeenCalledOnce();
  });

  it('still runs custom validation after every checkbox in the group unmounts', async () => {
    const handleSubmit = vi.fn();
    const validate = vi.fn((value: unknown) =>
      (value as string[]).length > 0 ? null : 'required',
    );

    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-custom-validate-all-unmounted',
      onFormSubmit: handleSubmit,
      validate,
    });

    await screen.getByRole('button', { name: 'Remove' }).click();
    validate.mockClear();

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(validate).toHaveBeenCalled();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('clears a custom error when an inputless group becomes valid after submission', async () => {
    const handleSubmit = vi.fn();
    const validate = vi.fn((value: unknown) =>
      (value as string[]).length > 0 ? null : 'required',
    );

    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-clear-error-inputless',
      onFormSubmit: handleSubmit,
      validate,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(document.body.textContent).toContain('required');

    await screen.getByRole('button', { name: 'Remove' }).click();
    await screen.getByRole('button', { name: 'Select' }).click();

    await expect.poll(() => document.body.textContent).not.toContain('required');

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(handleSubmit).toHaveBeenCalledOnce();
  });

  it.each(['onSubmit', 'onBlur'] as const)(
    'does not validate on change with validationMode=%s after the final checkbox unmounts',
    async (validationMode) => {
      const validate = vi.fn(() => 'invalid');
      const screen = await render(CheckboxGroupUpstreamHost, {
        scenario: 'browser-form-no-onchange-after-unmount',
        validationMode,
        validate,
      });

      await screen.getByRole('button', { name: 'Remove' }).click();
      validate.mockClear();
      await screen.getByRole('button', { name: 'Select' }).click();

      expect(validate).not.toHaveBeenCalled();

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: [] });
    },
  );

  it.each(['onSubmit', 'onBlur'] as const)(
    'respects validationMode=%s when a controlled group starts without inputs',
    async (validationMode) => {
      const validate = vi.fn(() => 'invalid');
      const screen = await render(CheckboxGroupUpstreamHost, {
        scenario: 'browser-form-mode-inputless-controlled',
        validationMode,
        validate,
      });

      validate.mockClear();
      await screen.getByRole('button', { name: 'Select one' }).click();
      expect(validate).not.toHaveBeenCalled();

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: [] });

      await screen.getByRole('button', { name: 'Select two' }).click();
      expect(validate).toHaveBeenCalledTimes(validationMode === 'onSubmit' ? 2 : 1);
    },
  );

  it(
    'validates an inputless controlled group on change with validationMode=onChange',
    async () => {
      const validate = vi.fn(() => null);
      const screen = await render(CheckboxGroupUpstreamHost, {
        scenario: 'browser-form-onchange-inputless',
        validate,
      });

      validate.mockClear();
      await screen.getByRole('button', { name: 'Select' }).click();

      expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: ['one'] });
    },
  );

  it('validates an initially empty group through the imperative action', async () => {
    const validate = vi.fn(() => 'invalid');
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-imperative-validate',
      validate,
    });

    validate.mockClear();
    await screen.getByRole('button', { name: 'Validate' }).click();

    expect(validate).toHaveBeenCalledExactlyOnceWith([], { group: [] });
  });

  it('skips a disabled representative checkbox on a later focus attempt', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-skip-disabled-representative',
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(document.activeElement).toBe(screen.getByTestId('first').element());

    await screen.getByRole('button', { name: 'Disable first' }).click();
    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.activeElement).toBe(screen.getByTestId('second').element());
  });

  it('focuses the first child checkbox instead of a parent checkbox for Form errors', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-focus-first-child-not-parent',
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.activeElement).toBe(screen.getByTestId('first').element());
    expect(document.activeElement).not.toBe(screen.getByTestId('parent').element());
  });

  it('focuses a later invalid field when an inputless group is invalid without a control', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-focus-later-field-inputless',
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.activeElement).toBe(screen.getByTestId('email').element());
  });

  it('focuses a later invalid field when every checkbox in an invalid group is disabled', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-focus-later-field-all-disabled',
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(document.activeElement).toBe(screen.getByTestId('email').element());
  });

  it('excludes parent checkboxes from form submission', async () => {
    let submitted: FormDataEntryValue[] = [];
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-exclude-parent',
      onSubmit: (event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        submitted = formData.getAll('apple');
      },
    });

    const checkboxes = screen.getByRole('checkbox').all();
    const parentCheckbox = checkboxes[0]!.element() as HTMLElement;
    const checkbox3 = checkboxes[3]!;

    expect(parentCheckbox.getAttribute('aria-checked')).toBe('mixed');

    await checkbox3.click();
    expect(parentCheckbox.getAttribute('aria-checked')).toBe('true');

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(submitted).toEqual(['fuji-apple', 'gala-apple', 'granny-smith-apple']);
  });

  it('appends the id attribute of the error to aria-describedby of individual checkboxes', async () => {
    const screen = await render(CheckboxGroupUpstreamHost, {
      scenario: 'browser-form-error-aria-describedby',
    });

    const error = screen.getByTestId('error').element() as HTMLElement;
    expect(error).not.toBeNull();

    const checkbox1 = screen.getByRole('checkbox').all()[0]!.element() as HTMLElement;
    const description = screen.getByText('Description').element() as HTMLElement;
    expect(checkbox1.getAttribute('aria-describedby')).toContain(error.getAttribute('id'));
    expect(checkbox1.getAttribute('aria-describedby')).toContain(description.getAttribute('id'));
  });
});
