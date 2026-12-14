import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Select } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import SelectRegressionHost from './__fixtures__/SelectRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select />', () => {
  describeConformance(Select.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Select.Root,
    isButtonLike: true,
  }));

  it('enforces required native form validation without readonly hidden input and does not leak alignItemWithTrigger', async () => {
    const { container } = render(SelectRegressionHost, { mode: 'required-form' });
    const form = screen.getByTestId('form') as HTMLFormElement;
    const hidden = container.querySelector('input[name="pet"]') as HTMLInputElement;

    expect(hidden).not.toBeNull();
    expect(hidden.required).toBe(true);
    expect(hidden.readOnly).toBe(false);
    expect(form.checkValidity()).toBe(false);

    await fireEvent.click(screen.getByTestId('trigger'));
    const positioner = screen.getByTestId('positioner');
    expect(positioner.hasAttribute('alignItemWithTrigger')).toBe(false);
    expect(positioner.hasAttribute('alignitemwithtrigger')).toBe(false);

    await fireEvent.click(screen.getByTestId('opt-dog'));
    expect(hidden.value).toBe('dog');
    expect(form.checkValidity()).toBe(true);
  });

  it('serializes { value, label } object values as item.value instead of JSON', async () => {
    const { container } = render(SelectRegressionHost, { mode: 'object-value' });
    const hidden = container.querySelector('input[name="pet"]') as HTMLInputElement;

    expect(hidden.value).toBe('cat');

    await fireEvent.click(screen.getByTestId('trigger'));
    await fireEvent.click(screen.getByTestId('opt-bird'));
    expect(hidden.value).toBe('bird');
  });

  it('allows opening a readOnly Select without changing value on item click', async () => {
    render(SelectRegressionHost, { mode: 'readonly', readOnly: true });

    const trigger = screen.getByTestId('trigger');
    await fireEvent.click(trigger);
    expect(screen.getByTestId('popup')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('opt-dog'));
    expect(trigger.textContent).toContain('Cat');
  });

  it('does not trigger Field onBlur validation when focus moves from trigger into popup', async () => {
    const onValidate = vi.fn((val: unknown) => (val ? null : 'Required'));
    render(SelectRegressionHost, { mode: 'field-blur', onValidate });

    const trigger = screen.getByTestId('trigger');
    await fireEvent.click(trigger);
    const popup = screen.getByTestId('popup');

    await fireEvent.blur(trigger, { relatedTarget: popup });
    expect(onValidate).not.toHaveBeenCalled();
  });
});
