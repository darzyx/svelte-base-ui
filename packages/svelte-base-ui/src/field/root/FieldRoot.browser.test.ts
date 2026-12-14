import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import FieldRootValidationHost from './__fixtures__/FieldRootValidationHost.svelte';

describe('<Field.Root /> custom validity ownership (browser)', () => {
  it('ignores a message set outside the field on a control barred from validation', async () => {
    const onFormSubmit = vi.fn((_values: Record<string, any>) => {});

    const screen = await render(FieldRootValidationHost, {
      scenario: 'custom-validity-barred-ignore',
      onFormSubmit,
    });

    const control = screen.getByTestId('control').element() as HTMLInputElement;
    expect(control.willValidate).toBe(false);
    control.setCustomValidity('external error');

    control.value = 'abc';
    control.dispatchEvent(new Event('input', { bubbles: true }));
    await tick();

    expect(control).not.toHaveAttribute('data-invalid');
    expect(document.querySelector('[data-testid="error"]')).toBe(null);

    await screen.getByText('submit').click();
    await tick();

    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not write its own message to a barred control', async () => {
    const screen = await render(FieldRootValidationHost, {
      scenario: 'custom-validity-barred-no-write',
    });

    const control = screen.getByTestId('control').element() as HTMLInputElement;
    control.setCustomValidity('external error');

    control.value = 'abc';
    control.dispatchEvent(new Event('input', { bubbles: true }));
    await tick();

    expect(screen.getByTestId('error').element().textContent).toBe('custom error');

    await screen.getByText('make editable').click();
    await tick();

    expect(control.validationMessage).toBe('external error');
  });
});
