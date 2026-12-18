import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import PasswordFieldRootHost from '../__fixtures__/PasswordFieldRootHost.svelte';

describe('<PasswordField.Root /> submission (browser)', () => {
  it.each([
    {
      name: 'a submit button',
      hides: true,
      trigger: 'submit-button' as const,
      updateOnSubmit: false,
      controlled: false,
    },
    {
      name: 'a submit button whose onsubmit updates state',
      hides: true,
      trigger: 'submit-button' as const,
      updateOnSubmit: true,
      controlled: false,
    },
    {
      name: 'requestSubmit() in onclick',
      hides: true,
      trigger: 'request-submit' as const,
      updateOnSubmit: false,
      controlled: false,
    },
    {
      name: 'form.submit() in onclick, which fires no submit event or hide',
      hides: false,
      trigger: 'submit-method' as const,
      updateOnSubmit: false,
      controlled: false,
    },
    {
      name: 'a submit button whose onsubmit updates state, with `revealed` controlled',
      hides: true,
      trigger: 'submit-button' as const,
      updateOnSubmit: true,
      controlled: true,
    },
  ])(
    'has type password or autocomplete off when the form data is built after submitting through $name',
    async ({ trigger, updateOnSubmit, controlled, hides }) => {
      const screen = await render(PasswordFieldRootHost, {
        scenario: 'browser-submission',
        browserTrigger: trigger,
        browserUpdateOnSubmit: updateOnSubmit,
        browserControlled: controlled,
      });

      const input = document.querySelector<HTMLInputElement>('input[name="password"]')!;
      // What the browser sees when it reads the form: a password field, or a text field with
      // autocomplete off.
      const seenAtFormData: string[] = [];
      input.form!.addEventListener('formdata', () => {
        seenAtFormData.push(
          input.type === 'password' || input.autocomplete === 'off'
            ? 'protected'
            : `${input.type}, ${input.autocomplete}`,
        );
      });

      expect(input.type).toBe('text');

      await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

      await vi.waitFor(() => {
        expect(seenAtFormData).toEqual(['protected']);
      });

      if (hides) {
        await vi.waitFor(() => {
          expect(input.type).toBe('password');
        });
      } else {
        // Flush a couple of animation frames so any unexpected hide would have committed.
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        expect(input.type).toBe('text');
      }
    },
  );
});
