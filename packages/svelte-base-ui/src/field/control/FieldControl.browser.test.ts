import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import FieldControlHost from './__fixtures__/FieldControlHost.svelte';

describe('<Field.Control /> (browser)', () => {
  it('validates once when Enter implicitly submits a form', async () => {
    const validate = vi.fn((_value: unknown) => null);
    const handleSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

    const screen = await render(FieldControlHost, {
      scenario: 'enter-implicit-submit',
      validate,
      onSubmit: handleSubmit,
    });

    const control = screen.getByRole('textbox').element() as HTMLInputElement;

    await userEvent.click(control);
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => validate.mock.calls.length).toBe(1);
    expect(handleSubmit).toHaveBeenCalledTimes(1);
  });

  it('validates when Enter does not implicitly submit the form', async () => {
    const validate = vi.fn((_value: unknown) => null);
    const handleSubmit = vi.fn((_event: SubmitEvent) => {});

    await render(FieldControlHost, {
      scenario: 'enter-no-implicit-submit',
      validate,
      onSubmit: handleSubmit,
    });

    const control = document.querySelector('input') as HTMLInputElement;

    await userEvent.click(control);
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => validate.mock.calls.length).toBe(1);
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('validates when a disabled submit button blocks implicit submission', async () => {
    const validate = vi.fn((_value: unknown) => null);
    const handleSubmit = vi.fn((_event: SubmitEvent) => {});

    const screen = await render(FieldControlHost, {
      scenario: 'enter-disabled-submit',
      validate,
      onSubmit: handleSubmit,
    });

    const control = screen.getByRole('textbox').element() as HTMLInputElement;

    await userEvent.click(control);
    await userEvent.keyboard('{Enter}');

    await expect.poll(() => validate.mock.calls.length).toBe(1);
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
