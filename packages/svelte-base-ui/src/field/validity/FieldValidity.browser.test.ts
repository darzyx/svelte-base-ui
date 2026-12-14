import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import type { FieldValidityState } from '../index.js';
import FieldValidityHost from './__fixtures__/FieldValidityHost.svelte';

describe('<Field.Validity /> (browser)', () => {
  it('defers badInput during required change revalidation', async () => {
    const handleValidity = vi.fn((_state: FieldValidityState) => {});

    const screen = await render(FieldValidityHost, {
      scenario: 'bad-input-defer',
      onValidity: handleValidity,
    });

    const inputLocator = screen.getByRole('spinbutton');
    const input = inputLocator.element() as HTMLInputElement;

    await userEvent.type(input, '1{Tab}');
    await tick();

    expect(handleValidity.mock.lastCall?.[0].value).toBe('1');
    expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);

    await userEvent.click(input);
    input.select();
    await userEvent.keyboard('e');
    await tick();

    expect(input.validity.valueMissing).toBe(true);
    expect(input.validity.badInput).toBe(true);
    expect(handleValidity.mock.lastCall?.[0].value).toBe('1');
    expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
    expect(handleValidity.mock.lastCall?.[0].validity.badInput).toBe(false);
    expect(document.body.textContent).not.toContain('Required');
    expect(document.body.textContent).not.toContain('Invalid number');
  });
});
