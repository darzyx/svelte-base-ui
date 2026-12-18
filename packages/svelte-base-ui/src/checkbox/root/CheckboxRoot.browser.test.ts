import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { Checkbox } from '../index.js';
import CheckboxRootUpstreamHost from './__fixtures__/CheckboxRootUpstreamHost.svelte';

function createFormDataSpy(name: string) {
  return vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget as HTMLFormElement);
    return formData.get(name);
  });
}

function makeVisible(el: HTMLElement) {
  el.style.display = 'inline-block';
  el.style.width = '24px';
  el.style.height = '24px';
}

describe('<Checkbox.Root /> Form (browser)', () => {
  it('should include the checkbox value in form submission, matching native checkbox behavior', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-submit-field',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    const submitButton = screen.getByRole('button').element() as HTMLButtonElement;

    submitButton.click();
    flushSync();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

    checkbox.click();
    flushSync();

    submitButton.click();
    flushSync();

    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');
  });

  it('submits the form when Enter is pressed while focused', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget as HTMLFormElement);
      return {
        value: formData.get('test-checkbox'),
        submitter: event.submitter,
      };
    });
    const submitClickSpy = vi.fn();

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-submit',
      onSubmit: submitSpy,
      onSubmitClick: submitClickSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      expect(submitSpy.mock.calls.length).toBe(1);
    });
    expect(submitSpy.mock.results.at(-1)?.value.value).toBe(null);
    expect(submitSpy.mock.results.at(-1)?.value.submitter).toBe(
      screen.getByRole('button', { name: 'Submit' }).element(),
    );
    expect(submitClickSpy.mock.calls.length).toBe(1);
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('does not submit the form with Enter when the consumer prevents default', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-consumer-prevent',
      onSubmit: submitSpy,
      onkeydown: (event: KeyboardEvent) => event.preventDefault(),
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    expect(submitSpy.mock.calls.length).toBe(0);
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('does not submit the form with Enter when an ancestor prevents default', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });
    const keyDownSpy = vi.fn((event: KeyboardEvent) => {
      const defaultPrevented = event.defaultPrevented;
      event.preventDefault();
      return defaultPrevented;
    });

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-ancestor-prevent',
      onSubmit: submitSpy,
      onFormKeyDown: keyDownSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    expect(keyDownSpy.mock.results.at(-1)?.value).toBe(false);
    expect(submitSpy.mock.calls.length).toBe(0);
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('submits the form with Enter when readOnly', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      return event.submitter;
    });

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-readonly',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      expect(submitSpy.mock.calls.length).toBe(1);
    });
    expect(submitSpy.mock.results.at(-1)?.value).toBe(
      screen.getByRole('button', { name: 'Submit' }).element(),
    );
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('submits the form once with Enter when rendered as a native button', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      return event.submitter;
    });
    const submitClickSpy = vi.fn();

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-native-button',
      onSubmit: submitSpy,
      onSubmitClick: submitClickSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      expect(submitSpy.mock.calls.length).toBe(1);
    });
    expect(submitSpy.mock.results.at(-1)?.value).toBe(
      screen.getByRole('button', { name: 'Submit' }).element(),
    );
    expect(submitClickSpy.mock.calls.length).toBe(1);
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('does not submit the form with Enter when there is no submit button', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-no-submitter',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    expect(submitSpy.mock.calls.length).toBe(0);
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('does not submit the form with Enter when the default button is disabled', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-enter-disabled-submitter',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    expect(submitSpy.mock.calls.length).toBe(0);
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('submits to an external form when `form` is provided', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-external',
      onSubmit: submitSpy,
    });

    const checkboxLocator = screen.getByRole('checkbox');
    makeVisible(checkboxLocator.element() as HTMLElement);

    await checkboxLocator.click();
    await screen.getByRole('button').click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');
  });

  it('submits to an external form with Enter when `form` is provided', async () => {
    const submitSpy = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      return event.submitter;
    });

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-external-enter',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    makeVisible(checkbox);

    await userEvent.tab();
    expect(document.activeElement).toBe(checkbox);

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      expect(submitSpy.mock.calls.length).toBe(1);
    });
    expect(submitSpy.mock.results.at(-1)?.value).toBe(screen.getByRole('button').element());
    expect(checkbox.getAttribute('aria-checked')).toBe('false');
  });

  it('submits uncheckedValue to an external form when unchecked', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-external-unchecked',
      onSubmit: submitSpy,
    });

    await screen.getByRole('button').click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('off');
  });

  it('should include the custom checkbox value in form submission, matching native checkbox behavior', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-custom-value',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    const submitButton = screen.getByRole('button').element() as HTMLButtonElement;

    submitButton.click();
    flushSync();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

    checkbox.click();
    flushSync();

    submitButton.click();
    flushSync();

    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('test-value');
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

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-native-comparison',
      onNativeSubmit: nativeSubmitSpy,
      onSubmit: customSubmitSpy,
    });

    const checkboxes = screen.getByRole('checkbox').all();
    const nativeCheckbox = checkboxes[0]!;
    const customCheckbox = checkboxes[1]!;
    makeVisible(customCheckbox.element() as HTMLElement);

    const nativeSubmitButton = screen.getByRole('button', { name: 'Submit Native' });
    const customSubmitButton = screen.getByRole('button', { name: 'Submit Custom' });

    await nativeSubmitButton.click();
    expect(nativeSubmitSpy.mock.results.at(-1)?.value.get).toBe(null);
    expect(nativeSubmitSpy.mock.results.at(-1)?.value.getAll).toEqual([]);

    await nativeCheckbox.click();
    await nativeSubmitButton.click();
    expect(nativeSubmitSpy.mock.results.at(-1)?.value.get).toBe('on');

    await customSubmitButton.click();
    expect(customSubmitSpy.mock.results.at(-1)?.value.get).toBe(null);
    expect(customSubmitSpy.mock.results.at(-1)?.value.getAll).toEqual([]);

    await customCheckbox.click();
    await customSubmitButton.click();
    expect(customSubmitSpy.mock.results.at(-1)?.value.get).toBe('on');
  });

  it('should submit uncheckedValue when checkbox is unchecked and uncheckedValue is specified', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-unchecked-value',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    const submitButton = screen.getByRole('button').element() as HTMLButtonElement;

    submitButton.click();
    flushSync();
    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('off');

    checkbox.click();
    flushSync();

    submitButton.click();
    flushSync();
    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('on');

    checkbox.click();
    flushSync();

    submitButton.click();
    flushSync();
    expect(submitSpy.mock.calls.length).toBe(3);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('off');
  });

  it('does not submit uncheckedValue when disabled', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-disabled-unchecked',
      onSubmit: submitSpy,
    });

    await screen.getByRole('button', { name: 'Submit' }).click();

    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe(null);
  });

  it('should submit custom uncheckedValue when checkbox is unchecked', async () => {
    const submitSpy = createFormDataSpy('test-checkbox');

    const screen = await render(CheckboxRootUpstreamHost, {
      scenario: 'form-custom-unchecked-value',
      onSubmit: submitSpy,
    });

    const checkbox = screen.getByRole('checkbox').element() as HTMLElement;
    const submitButton = screen.getByRole('button').element() as HTMLButtonElement;

    submitButton.click();
    flushSync();
    expect(submitSpy.mock.calls.length).toBe(1);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('false');

    checkbox.click();
    flushSync();

    submitButton.click();
    flushSync();
    expect(submitSpy.mock.calls.length).toBe(2);
    expect(submitSpy.mock.results.at(-1)?.value).toBe('true');
  });

  describe('hidden input size', () => {
    it('grows from zero size to an on-screen 1px box when reported invalid', async () => {
      const { container } = await render(Checkbox.Root, { required: true });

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
