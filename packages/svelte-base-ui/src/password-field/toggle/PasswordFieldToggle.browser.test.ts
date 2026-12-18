import { mount, unmount } from 'svelte';
import { describe, expect, it, onTestFinished } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import PasswordFieldToggleHost from '../__fixtures__/PasswordFieldToggleHost.svelte';

describe('<PasswordField.Toggle /> focus management (browser)', () => {
  it('keeps focus and the selection on the input when toggled with a pointer', async () => {
    const screen = await render(PasswordFieldToggleHost, {
      scenario: 'browser-focus-input',
    });

    const input = document.querySelector('input')!;
    input.focus();
    input.setSelectionRange(2, 4);

    await userEvent.click(screen.getByRole('button'));

    expect(document.activeElement).toBe(input);
    expect(input.type).toBe('text');
    // No explicit restoration: focus never leaves the input, and the browser keeps the
    // selection across the `password`/`text` swap on its own.
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(4);
  });

  it('keeps focus on the input when toggled with a pointer inside a closed shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadowRoot = host.attachShadow({ mode: 'closed' });
    const container = shadowRoot.appendChild(document.createElement('div'));

    const instance = mount(PasswordFieldToggleHost, {
      target: container,
      props: { scenario: 'browser-focus-default' },
    });
    onTestFinished(() => {
      void unmount(instance);
      host.remove();
    });

    const input = shadowRoot.querySelector('input')!;
    input.focus();
    expect(shadowRoot.activeElement).toBe(input);

    // A locator can't reach into a closed shadow root, so click the host where the toggle is.
    const buttonRect = shadowRoot.querySelector('button')!.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();
    await userEvent.click(host, {
      position: {
        x: buttonRect.left - hostRect.left + buttonRect.width / 2,
        y: buttonRect.top - hostRect.top + buttonRect.height / 2,
      },
    });

    expect(shadowRoot.activeElement).toBe(input);
    expect(input.type).toBe('text');
  });

  it('moves focus to the toggle when it is pressed while the input is not focused', async () => {
    const screen = await render(PasswordFieldToggleHost, {
      scenario: 'browser-focus-default',
    });

    const button = screen.getByRole('button').element() as HTMLButtonElement;
    await userEvent.click(screen.getByRole('button'));

    expect(document.activeElement).toBe(button);
    expect(document.querySelector('input')?.type).toBe('text');
  });

  it('keeps focus on the toggle when activated with the keyboard', async () => {
    const screen = await render(PasswordFieldToggleHost, {
      scenario: 'browser-focus-default',
    });

    const button = screen.getByRole('button').element() as HTMLButtonElement;
    button.focus();

    await userEvent.keyboard('[Space]');

    expect(document.activeElement).toBe(button);
    expect(document.querySelector('input')?.type).toBe('text');
  });
});
