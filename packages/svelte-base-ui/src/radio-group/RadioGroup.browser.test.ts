import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import tlUserEvent from '@testing-library/user-event';
import RadioGroupUpstreamHost from './__fixtures__/RadioGroupUpstreamHost.svelte';
import RadioGroupTabStopHost from './__fixtures__/RadioGroupTabStopHost.svelte';

describe('<RadioGroup /> (browser)', () => {
  it('should return null when no radio is selected (matching native behavior)', async () => {
    let submittedValue: FormDataEntryValue | null = 'not-called';
    const screen = await render(RadioGroupUpstreamHost, {
      scenario: 'browser-null-when-unselected-submit',
      onSubmit: (event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        submittedValue = formData.get('test-group');
      },
    });

    await screen.getByRole('button', { name: 'Submit' }).click();
    expect(submittedValue).toBe(null);
  });

  it('should return null in form data when no radio is selected', async () => {
    const screen = await render(RadioGroupUpstreamHost, {
      scenario: 'browser-null-in-form-data',
    });

    const form = screen.getByTestId('form').element() as HTMLFormElement;
    expect(new FormData(form).get('group')).toBe(null);
  });

  it('should include selected radio value in form data', async () => {
    const screen = await render(RadioGroupUpstreamHost, {
      scenario: 'browser-selected-in-form-data',
    });

    const radio = screen.getByTestId('radio-a').element() as HTMLElement;
    const form = screen.getByTestId('form').element() as HTMLFormElement;

    radio.click();
    flushSync();

    expect(new FormData(form).get('group')).toBe('a');
  });

  describe('direction: rtl', () => {
    it('moves focus with arrow keys and Tab', async () => {
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'arrow-nav-direction',
        direction: 'rtl',
      });

      const a = screen.getByTestId('a').element() as HTMLElement;
      const b = screen.getByTestId('b').element() as HTMLElement;
      const c = screen.getByTestId('c').element() as HTMLElement;
      const after = screen.getByTestId('after').element() as HTMLElement;

      a.focus();
      expect(document.activeElement).toBe(a);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(b);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(c);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(a);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(c);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(b);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(a);

      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(c);

      await userEvent.keyboard('{ArrowLeft}');
      expect(document.activeElement).toBe(a);

      const user = tlUserEvent.setup();
      await user.tab();
      expect(document.activeElement).toBe(after);

      await user.tab({ shift: true });
      expect(document.activeElement).toBe(a);

      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(c);

      await user.tab({ shift: true });
      await user.tab();
      expect(document.activeElement).toBe(c);
    });

    it('when Shift is pressed arrow keys move focus normally', async () => {
      const user = tlUserEvent.setup();
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'arrow-nav-shift-direction',
        direction: 'rtl',
      });

      const a = screen.getByTestId('a').element() as HTMLElement;
      const b = screen.getByTestId('b').element() as HTMLElement;
      const c = screen.getByTestId('c').element() as HTMLElement;

      await user.tab();
      expect(document.activeElement).toBe(a);

      await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
      expect(document.activeElement).toBe(b);

      await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
      expect(document.activeElement).toBe(c);
    });
  });

  describe('Form', () => {
    it('submits to an external form when `form` is provided', async () => {
      const submitSpy = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        return formData.get('group');
      });

      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-external',
        onSubmit: submitSpy,
      });

      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value).toBe('b');
    });

    it('projects an enabled selected radio, matching native form data', async () => {
      const handleSubmit = vi.fn();
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-project-enabled',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form').element() as HTMLFormElement;
      expect(new FormData(form).getAll('choice')).toEqual(['a']);

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: 'a' });
    });

    it('excludes a radio disabled through an ancestor <fieldset disabled> to match native form data', async () => {
      const handleSubmit = vi.fn();
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-exclude-fieldset-disabled',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form').element() as HTMLFormElement;
      expect(new FormData(form).getAll('choice')).toEqual([]);

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: null });
    });

    it('includes a selected radio after its ancestor fieldset is enabled', async () => {
      const handleSubmit = vi.fn();
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-enable-fieldset',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form').element() as HTMLFormElement;
      expect(new FormData(form).getAll('choice')).toEqual([]);

      await screen.getByRole('button', { name: 'Enable' }).click();
      expect(new FormData(form).getAll('choice')).toEqual(['a']);

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: 'a' });
    });

    it('omits a radio associated to another form via the `form` prop', async () => {
      const handleSubmit = vi.fn();
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-external-form-prop',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form').element() as HTMLFormElement;
      expect(new FormData(form).getAll('choice')).toEqual([]);

      await screen.getByRole('button', { name: 'Submit' }).click();
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: null });
    });

    it('includes a context-portaled radio without native form association in onFormSubmit', async () => {
      const handleSubmit = vi.fn();
      const portalContainer = document.createElement('div');
      document.body.append(portalContainer);

      try {
        const screen = await render(RadioGroupUpstreamHost, {
          scenario: 'browser-form-portaled-radio',
          portalTarget: portalContainer,
          onFormSubmit: handleSubmit,
        });

        const form = screen.getByTestId('form').element() as HTMLFormElement;
        expect(new FormData(form).getAll('choice')).toEqual([]);

        await screen.getByRole('button', { name: 'Submit' }).click();
        expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: 'a' });
      } finally {
        portalContainer.remove();
      }
    });

    it('submits null when the selected radio in a required group is disabled, matching native validity', async () => {
      const handleSubmit = vi.fn();
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-disabled-selected-required',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form').element() as HTMLFormElement;
      expect(new FormData(form).getAll('choice')).toEqual([]);

      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(document.querySelector('[data-testid="error"]')).toBeNull();
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: null });
    });

    it('validates and focuses the first radio after its ancestor fieldset is enabled', async () => {
      const screen = await render(RadioGroupUpstreamHost, {
        scenario: 'browser-form-focus-after-fieldset-enabled',
      });

      await screen.getByRole('button', { name: 'Enable' }).click();
      await screen.getByRole('button', { name: 'Submit' }).click();

      expect(document.body.textContent).toContain('required');
      expect(document.activeElement).toBe(screen.getByTestId('item-a').element());
    });
  });

  describe('hidden input size', () => {
    it('grows from zero size to an on-screen 1px box when reported invalid', async () => {
      const { container } = await render(RadioGroupTabStopHost, {
        scenario: 'hidden-input-size',
      });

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
