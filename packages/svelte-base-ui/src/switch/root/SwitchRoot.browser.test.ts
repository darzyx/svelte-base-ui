import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { Switch } from '../index.js';
import SwitchRootUpstreamHost from './__fixtures__/SwitchRootUpstreamHost.svelte';

function createFormDataSpy(name: string) {
  return vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget as HTMLFormElement);
    return formData.get(name);
  });
}

describe('<Switch.Root /> Form (browser)', () => {
  it('preserves Field validation props through canceled changes, submit, and reset', async () => {
    let cancelChanges = true;
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-validation-lifecycle',
      onSubmit: submitSpy,
      cancelChanges: () => cancelChanges,
    });

    const switchLocator = screen.getByRole('switch');
    const switchElement = switchLocator.element() as HTMLElement;
    switchElement.style.display = 'inline-block';
    switchElement.style.width = '40px';
    switchElement.style.height = '24px';

    const description = screen.getByTestId('description').element() as HTMLElement;
    expect(switchElement.getAttribute('aria-describedby')).toBe(
      `external-description ${description.id}`,
    );

    await switchLocator.click();
    expect(switchElement.getAttribute('aria-checked')).toBe('false');

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(submitSpy).not.toHaveBeenCalled();
    expect(switchElement.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByTestId('error').element().textContent).toContain('required');

    cancelChanges = false;
    await switchLocator.click();
    expect(switchElement.getAttribute('aria-checked')).toBe('true');
    expect(switchElement.getAttribute('aria-invalid')).toBeNull();
    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(submitSpy).toHaveBeenCalledTimes(1);

    await screen.getByRole('button', { name: 'Reset' }).click();
    expect(switchElement.getAttribute('aria-checked')).toBe('true');
    expect(switchElement.getAttribute('aria-invalid')).toBeNull();
    expect(switchElement.getAttribute('aria-describedby')).toBe(
      `external-description ${description.id}`,
    );
  });

  it('should include the switch value in form submission, matching native checkbox behavior', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-submit-field',
      onSubmit: submitSpy,
    });

    const switchLocator = screen.getByRole('switch');
    const switchEl = switchLocator.element() as HTMLElement;
    switchEl.style.display = 'inline-block';
    switchEl.style.width = '40px';
    switchEl.style.height = '24px';
    const submitButton = screen.getByRole('button');

    await submitButton.click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

    await switchLocator.click();
    await submitButton.click();

    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');
  });

  it('submits to an external form when `form` is provided', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-external',
      onSubmit: submitSpy,
    });

    const switchLocator = screen.getByRole('switch');
    const switchEl = switchLocator.element() as HTMLElement;
    switchEl.style.display = 'inline-block';
    switchEl.style.width = '40px';
    switchEl.style.height = '24px';

    await switchLocator.click();
    await screen.getByRole('button').click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');
  });

  it('submits uncheckedValue to an external form when off', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-external-unchecked',
      onSubmit: submitSpy,
    });

    await screen.getByRole('button').click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('off');
  });

  it('does not submit uncheckedValue when disabled', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-disabled-unchecked',
      onSubmit: submitSpy,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe(null);
  });

  it('matches native checkbox form submission behavior', async () => {
    const nativeSubmitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget as HTMLFormElement);
      return {
        get: formData.get('native'),
        getAll: formData.getAll('native'),
      };
    });

    const customSubmitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget as HTMLFormElement);
      return {
        get: formData.get('custom'),
        getAll: formData.getAll('custom'),
      };
    });

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-native-comparison',
      onNativeSubmit: nativeSubmitSpy,
      onSubmit: customSubmitSpy,
    });

    const nativeCheckbox = screen.getByRole('checkbox');
    const nativeSubmitButton = screen.getByRole('button', { name: 'Submit Native' });

    await nativeSubmitButton.click();
    expect(nativeSubmitSpy.mock.results.at(-1)?.value.get).toBe(null);
    expect(nativeSubmitSpy.mock.results.at(-1)?.value.getAll).toEqual([]);

    await nativeCheckbox.click();
    await nativeSubmitButton.click();
    expect(nativeSubmitSpy.mock.results.at(-1)?.value.get).toBe('on');

    const customSwitch = screen.getByRole('switch');
    const customSwitchEl = customSwitch.element() as HTMLElement;
    customSwitchEl.style.display = 'inline-block';
    customSwitchEl.style.width = '40px';
    customSwitchEl.style.height = '24px';
    const customSubmitButton = screen.getByRole('button', { name: 'Submit Custom' });

    await customSubmitButton.click();
    expect(customSubmitSpy.mock.results.at(-1)?.value.get).toBe(null);
    expect(customSubmitSpy.mock.results.at(-1)?.value.getAll).toEqual([]);

    await customSwitch.click();
    await customSubmitButton.click();
    expect(customSubmitSpy.mock.results.at(-1)?.value.get).toBe('on');
  });

  it('should submit uncheckedValue when switch is off and uncheckedValue is specified', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-unchecked-value',
      onSubmit: submitSpy,
    });

    const switchLocator = screen.getByRole('switch');
    const switchEl = switchLocator.element() as HTMLElement;
    switchEl.style.display = 'inline-block';
    switchEl.style.width = '40px';
    switchEl.style.height = '24px';
    const submitButton = screen.getByRole('button');

    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('off');

    await switchLocator.click();
    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');

    await switchLocator.click();
    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(3);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('off');
  });

  it('should submit custom uncheckedValue when switch is off', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-custom-unchecked-value',
      onSubmit: submitSpy,
    });

    const switchLocator = screen.getByRole('switch');
    const switchEl = switchLocator.element() as HTMLElement;
    switchEl.style.display = 'inline-block';
    switchEl.style.width = '40px';
    switchEl.style.height = '24px';
    const submitButton = screen.getByRole('button');

    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('false');

    await switchLocator.click();
    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');
  });

  it('submits custom value and uncheckedValue across an off/on/off cycle', async () => {
    const submitSpy = createFormDataSpy('test-switch');

    const screen = await render(SwitchRootUpstreamHost, {
      scenario: 'form-value-and-unchecked',
      onSubmit: submitSpy,
    });

    const switchLocator = screen.getByRole('switch');
    const switchEl = switchLocator.element() as HTMLElement;
    switchEl.style.display = 'inline-block';
    switchEl.style.width = '40px';
    switchEl.style.height = '24px';
    const submitButton = screen.getByRole('button');

    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('no');

    await switchLocator.click();
    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('yes');

    await switchLocator.click();
    await submitButton.click();
    expect(submitSpy.mock.calls.length).toBe(3);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('no');
  });

  describe('hidden input size', () => {
    it('grows from zero size to an on-screen 1px box when reported invalid', async () => {
      const { container } = await render(Switch.Root, { required: true });

      const input = container.querySelector<HTMLInputElement>('input[aria-hidden]')!;
      input.setCustomValidity('Invalid');
      expect(input.validity.valid).toBe(false);
      const before = input.getBoundingClientRect();
      expect({ top: before.top, width: before.width, height: before.height }).toEqual({
        top: 0,
        width: 0,
        height: 0,
      });

      input.reportValidity();
      flushSync();

      const after = input.getBoundingClientRect();
      expect({ top: after.top, width: after.width, height: after.height }).toEqual({
        top: 0,
        width: 1,
        height: 1,
      });
    });
  });
});
