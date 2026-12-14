import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Form } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import FormTestHost from './__fixtures__/FormTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Form />', () => {
  describeConformance(Form, () => ({
    refInstanceof: HTMLFormElement,
  }));

  it('blocks onFormSubmit when invalid, focuses first invalid control, and submits collected values when valid', async () => {
    const onFormSubmit = vi.fn();
    render(FormTestHost, { onFormSubmit });

    const form = screen.getByTestId('form') as HTMLFormElement;
    const email = screen.getByTestId('email-input') as HTMLInputElement;

    // Submit empty -> invalid, focuses email input
    await fireEvent.submit(form);
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(email);

    // Fill valid email and submit -> collects values
    await fireEvent.input(email, { target: { value: 'user@example.com' } });
    await fireEvent.submit(form);
    expect(onFormSubmit).toHaveBeenCalledWith({ email: 'user@example.com' }, expect.anything());
  });

  it('displays server errors passed via errors prop and clears them on input change', async () => {
    render(FormTestHost, { errors: { email: 'Already taken' } });

    expect(screen.getByTestId('email-error').textContent).toBe('Already taken');
    const email = screen.getByTestId('email-input') as HTMLInputElement;
    await fireEvent.input(email, { target: { value: 'new@example.com' } });
    expect(screen.queryByTestId('email-error')).toBeNull();
  });
});
