import os from 'node:os';
import path from 'node:path';
import { hydrate, unmount, type Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../../internals/reasons.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import type { PasswordFieldRootChangeEventDetails } from '../types.js';
import PasswordFieldRootHost from '../__fixtures__/PasswordFieldRootHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

let ssrServerPromise: Promise<ViteDevServer> | null = null;
function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-pwroot-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
      ),
      configFile: false,
      appType: 'custom',
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, hmr: false },
      optimizeDeps: { noDiscovery: true },
      ssr: { external: true, optimizeDeps: { noDiscovery: true } },
      plugins: [svelte({ compilerOptions: { hmr: false } })],
    });
  }
  return ssrServerPromise;
}

async function renderSsrToDom(component: Component<any, any, any>, props: Record<string, any>) {
  const filename = getSvelteComponentFilename(component);
  if (!filename) {
    throw new Error('Could not resolve component filename for SSR');
  }
  const server = await getSsrServer();
  const [{ render: ssrRender }, ssrMod] = await Promise.all([
    server.ssrLoadModule('svelte/server'),
    server.ssrLoadModule(filename),
  ]);
  const rendered = ssrRender(ssrMod.default, { props });
  const container = document.createElement('div');
  container.innerHTML = rendered.body;
  document.body.appendChild(container);
  let instance: Record<string, any> | null = null;
  return {
    container,
    hydrateClient() {
      instance = hydrate(component, { target: container, props });
    },
    cleanup() {
      if (instance) {
        void unmount(instance);
        instance = null;
      }
      container.remove();
    },
  };
}

describe('<PasswordField.Root />', () => {
  afterEach(() => {
    cleanup();
  });

  async function clickToggle() {
    await fireEvent.click(screen.getByRole('button'));
  }

  describe('visibility state', () => {
    it('is hidden by default', () => {
      render(PasswordFieldRootHost, { scenario: 'basic' });

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
      expect(document.querySelector('input')).toHaveAttribute('type', 'password');
    });

    it('respects defaultRevealed (uncontrolled)', () => {
      render(PasswordFieldRootHost, { scenario: 'default-revealed', defaultRevealed: true });

      expect(document.querySelector('input')).toHaveAttribute('type', 'text');
    });

    it('respects revealed (controlled)', async () => {
      const { rerender } = render(PasswordFieldRootHost, {
        scenario: 'controlled-prop',
        revealedProp: false,
      });

      const input = document.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'password');

      await rerender({ scenario: 'controlled-prop', revealedProp: true });
      expect(input).toHaveAttribute('type', 'text');
    });

    it('supports Svelte 5 bind:revealed two-way binding', async () => {
      render(PasswordFieldRootHost, { scenario: 'bind-revealed' });

      const input = document.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'password');
      expect(screen.getByTestId('bound-revealed')).toHaveTextContent('false');

      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');
      expect(screen.getByTestId('bound-revealed')).toHaveTextContent('true');

      await clickToggle();
      expect(input).toHaveAttribute('type', 'password');
      expect(screen.getByTestId('bound-revealed')).toHaveTextContent('false');
    });

    it('does not flip the type locally when controlled (click only notifies)', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, {
        scenario: 'controlled-locked',
        onRevealedChange,
      });

      const input = document.querySelector('input')!;
      await clickToggle();

      expect(onRevealedChange).toHaveBeenCalledTimes(1);
      expect(onRevealedChange.mock.calls[0]?.[0]).toBe(true);
      expect(input).toHaveAttribute('type', 'password');
    });
  });

  describe('prop: onRevealedChange', () => {
    it('fires when the toggle is pressed', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, { scenario: 'basic', onRevealedChange });

      await clickToggle();

      expect(onRevealedChange).toHaveBeenCalledTimes(1);
      expect(onRevealedChange.mock.calls[0]?.[0]).toBe(true);
      expect(onRevealedChange.mock.calls[0]?.[1].reason).toBe(REASONS.none);
      expect(onRevealedChange.mock.calls[0]?.[1].event).toBeInstanceOf(MouseEvent);
      expect(onRevealedChange.mock.calls[0]?.[1].trigger).toBe(screen.getByRole('button'));
    });

    it('does not change visibility when the event is canceled', async () => {
      const onRevealedChange = vi.fn(
        (_revealed: boolean, eventDetails: PasswordFieldRootChangeEventDetails) => {
          eventDetails.cancel();
        },
      );

      render(PasswordFieldRootHost, { scenario: 'basic', onRevealedChange });

      await clickToggle();

      expect(onRevealedChange).toHaveBeenCalledTimes(1);
      expect(document.querySelector('input')).toHaveAttribute('type', 'password');
    });
  });

  describe('prop: disabled', () => {
    it('disables the input and the toggle', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, { scenario: 'disabled', onRevealedChange });

      const input = document.querySelector('input')!;
      const button = screen.getByRole('button');

      expect(input).toBeDisabled();
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('data-disabled', '');

      await fireEvent.click(button);

      expect(onRevealedChange).toHaveBeenCalledTimes(0);
    });
  });

  describe('prop: id', () => {
    it('sets the id of the input and points aria-controls at it', async () => {
      const { rerender } = render(PasswordFieldRootHost, { scenario: 'id-prop', id: 'first' });

      expect(document.querySelector('input')).toHaveAttribute('id', 'first');
      expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'first');
      expect(screen.getByTestId('group')).not.toHaveAttribute('id');

      await rerender({ scenario: 'id-prop', id: 'second' });

      expect(document.querySelector('input')).toHaveAttribute('id', 'second');
      expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'second');
    });
  });

  it('generates an id that is present in server-rendered markup', async () => {
    const ssr = await renderSsrToDom(PasswordFieldRootHost, { scenario: 'basic' });
    try {
      const input = ssr.container.querySelector('input')!;
      expect(input.id).not.toBe('');
      expect(ssr.container.querySelector('button')).toHaveAttribute('aria-controls', input.id);
    } finally {
      ssr.cleanup();
    }
  });

  describe('Fieldset integration', () => {
    it('is disabled by a surrounding Fieldset.Root without a Field.Root', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, { scenario: 'fieldset-disabled', onRevealedChange });

      const input = document.querySelector('input')!;
      const toggle = screen.getByRole('button');
      expect(input).toHaveAttribute('type', 'password');

      await fireEvent.click(toggle);

      expect(input).toHaveAttribute('type', 'password');
      expect(onRevealedChange).toHaveBeenCalledTimes(0);
    });
  });

  describe('Field integration', () => {
    it('is disabled by a surrounding Field.Root', () => {
      render(PasswordFieldRootHost, { scenario: 'field-disabled' });

      expect(document.querySelector('input')).toBeDisabled();
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('uses the id from Field.Root in server-rendered markup and keeps it after mount', async () => {
      const ssr = await renderSsrToDom(PasswordFieldRootHost, { scenario: 'field-ssr' });
      try {
        const input = ssr.container.querySelector('input')!;
        const serverId = input.id;
        expect(serverId).not.toBe('');
        expect(ssr.container.querySelector('button')).toHaveAttribute('aria-controls', serverId);
        expect(ssr.container.querySelector('label')).toHaveAttribute('for', serverId);

        ssr.hydrateClient();
        await flushMicrotasks();

        expect(ssr.container.querySelector('input')).toHaveAttribute('id', serverId);
        expect(ssr.container.querySelector('button')).toHaveAttribute('aria-controls', serverId);
        expect(ssr.container.querySelector('label')).toHaveAttribute('for', serverId);
      } finally {
        ssr.cleanup();
      }
    });

    it('registers an explicit id with Field.Root', () => {
      render(PasswordFieldRootHost, { scenario: 'field-explicit-id' });

      expect(document.querySelector('input')).toHaveAttribute('id', 'password');
      expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'password');
      expect(screen.getByText('Password')).toHaveAttribute('for', 'password');
    });
  });

  describe('form integration', () => {
    it.each([
      { name: 'masked', defaultRevealed: false, initialType: 'password', revealedType: 'text' },
      { name: 'revealed', defaultRevealed: true, initialType: 'text', revealedType: 'password' },
    ])(
      'restores the initial visibility when the form is reset and it was initially $name',
      async ({ defaultRevealed, initialType, revealedType }) => {
        const onRevealedChange = vi.fn();
        render(PasswordFieldRootHost, {
          scenario: 'form-reset',
          defaultRevealed,
          onRevealedChange,
        });

        const input = document.querySelector('input')!;
        await clickToggle();
        expect(input).toHaveAttribute('type', revealedType);

        await fireEvent.reset(input.form!);

        expect(input).toHaveAttribute('type', initialType);
        expect(onRevealedChange).toHaveBeenCalledTimes(2);
        expect(onRevealedChange.mock.lastCall?.[0]).toBe(defaultRevealed);
        expect(onRevealedChange.mock.lastCall?.[1].reason).toBe(REASONS.formReset);
      },
    );

    it('does not restore the visibility when the form-reset change is canceled', async () => {
      render(PasswordFieldRootHost, { scenario: 'form-reset-cancel' });

      const input = document.querySelector('input')!;
      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.reset(input.form!);

      expect(input).toHaveAttribute('type', 'text');
    });

    it.each([
      {
        name: 'cancels it',
        onReset: (event: Event) => event.preventDefault(),
        keepsValue: true,
      },
      {
        name: 'stops its propagation',
        onReset: (event: Event) => event.stopPropagation(),
        keepsValue: false,
      },
    ])(
      'restores the visibility when an onreset handler $name, which only affects the native reset',
      async ({ onReset, keepsValue }) => {
        const user = userEvent.setup();
        const onRevealedChange = vi.fn();
        render(PasswordFieldRootHost, {
          scenario: 'form-reset-handler',
          onReset,
          onRevealedChange,
        });

        const input = document.querySelector('input')!;
        await clickToggle();
        await user.type(input, '2');
        expect(input).toHaveAttribute('type', 'text');

        input.form!.reset();
        await flushMicrotasks();

        expect(input).toHaveValue(keepsValue ? 'hunter2' : 'hunter');
        expect(input).toHaveAttribute('type', 'password');
        expect(onRevealedChange.mock.lastCall?.[1].reason).toBe(REASONS.formReset);
      },
    );

    it('resets a controlled visibility through onRevealedChange', async () => {
      render(PasswordFieldRootHost, { scenario: 'form-reset-controlled' });

      const input = document.querySelector('input')!;
      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.reset(input.form!);

      expect(input).toHaveAttribute('type', 'password');
    });

    it('follows a `form` attribute changed by a re-render of only the input', async () => {
      const { rerender } = render(PasswordFieldRootHost, {
        scenario: 'form-attr-change',
        formAttr: 'a',
      });

      const input = document.querySelector('input')!;
      await clickToggle();
      await rerender({ scenario: 'form-attr-change', formAttr: 'b' });
      expect(input.form).toBe(document.querySelector('#b'));

      await fireEvent.reset(document.querySelector('#a')!);
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.reset(document.querySelector('#b')!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('follows a form that mounts after the field without re-rendering it', async () => {
      const { rerender } = render(PasswordFieldRootHost, {
        scenario: 'form-late-mount',
        showLateForm: false,
      });

      const input = document.querySelector('input')!;
      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      await rerender({ scenario: 'form-late-mount', showLateForm: true });
      expect(input.form).toBe(document.querySelector('#late'));

      await fireEvent.reset(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('restores the visibility on reset when the form and input are portaled into a shadow root', async () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadowRoot = host.attachShadow({ mode: 'open' });
      onTestFinished(() => host.remove());

      render(PasswordFieldRootHost, {
        scenario: 'form-portal-shadow',
        portalContainer: shadowRoot,
      });
      await flushMicrotasks();

      const input = shadowRoot.querySelector('input')!;
      await fireEvent.click(shadowRoot.querySelector('button')!);
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.reset(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('hides a revealed password when the form submits', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, { scenario: 'form-submit', onRevealedChange });

      const input = document.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(input.form!);

      expect(input).toHaveAttribute('type', 'password');
      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
      expect(onRevealedChange).toHaveBeenCalledTimes(1);
      expect(onRevealedChange.mock.lastCall?.[0]).toBe(false);
      expect(onRevealedChange.mock.lastCall?.[1].reason).toBe(REASONS.formSubmit);
    });

    it('keeps the password revealed when the form-submit change is canceled', async () => {
      render(PasswordFieldRootHost, { scenario: 'form-submit-cancel' });

      const input = document.querySelector('input')!;
      await fireEvent.submit(input.form!);

      expect(input).toHaveAttribute('type', 'text');
      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('hides the password on submit even if the submit handler stops propagation', async () => {
      render(PasswordFieldRootHost, {
        scenario: 'form-submit-stop-prop',
        stopSubmitPropagation: true,
      });

      const input = document.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('hides the password on submit and restores it on reset for an input mounted after the Root', async () => {
      const { rerender } = render(PasswordFieldRootHost, {
        scenario: 'form-late-input',
        showInput: false,
      });

      await rerender({ scenario: 'form-late-input', showInput: true });
      const input = document.querySelector('input')!;
      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(input.form!);
      expect(input).toHaveAttribute('type', 'password');
      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');

      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');
      await fireEvent.reset(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('hides the password on submit and restores it on reset when a render element mounts its input later', async () => {
      const { rerender } = render(PasswordFieldRootHost, {
        scenario: 'form-deferred-render-input',
        showInput: false,
      });

      await rerender({ scenario: 'form-deferred-render-input', showInput: true });
      const input = document.querySelector('input')!;
      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(input.form!);
      expect(input).toHaveAttribute('type', 'password');
      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');

      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');
      await fireEvent.reset(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('hides the password on submit when the form and input are portaled into a shadow root', async () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadowRoot = host.attachShadow({ mode: 'open' });
      onTestFinished(() => host.remove());

      render(PasswordFieldRootHost, {
        scenario: 'form-portal-shadow-submit',
        portalContainer: shadowRoot,
      });
      await flushMicrotasks();

      const input = shadowRoot.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it.each([
      { name: 'hides the password', cancelSubmit: false, expectedType: 'password' },
      {
        name: 'keeps the restored visibility when the form-submit change is canceled',
        cancelSubmit: true,
        expectedType: 'text',
      },
    ])(
      'applies a reset and then a submit in one handler in order, and $name',
      async ({ cancelSubmit, expectedType }) => {
        const changes: string[] = [];
        render(PasswordFieldRootHost, {
          scenario: 'form-reset-then-submit',
          cancelSubmit,
          onChanges: (entry: string) => changes.push(entry),
        });

        const input = document.querySelector('input')!;
        await clickToggle();
        expect(input).toHaveAttribute('type', 'password');

        input.form!.reset();
        input.form!.requestSubmit();
        await flushMicrotasks();

        expect(changes).toEqual([
          `false ${REASONS.none}`,
          `true ${REASONS.formReset}`,
          `false ${REASONS.formSubmit}`,
        ]);
        expect(input).toHaveAttribute('type', expectedType);
      },
    );

    it('reports a submit and a reset of a controlled field even when the visibility already matches', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, {
        scenario: 'form-controlled-already-matches',
        onRevealedChange,
      });

      const form = document.querySelector('form')!;
      expect(onRevealedChange).toHaveBeenCalledTimes(0);

      await fireEvent.submit(form);
      await fireEvent.reset(form);

      expect(
        onRevealedChange.mock.calls.map(([revealed, eventDetails]) => [
          revealed,
          eventDetails.reason,
        ]),
      ).toEqual([
        [false, REASONS.formSubmit],
        [false, REASONS.formReset],
      ]);
    });

    it('does not call onRevealedChange on reset of an uncontrolled field when the visibility would not change', async () => {
      const onRevealedChange = vi.fn();
      render(PasswordFieldRootHost, {
        scenario: 'form-uncontrolled-reset-noop',
        onRevealedChange,
      });

      await fireEvent.reset(document.querySelector('form')!);
      expect(onRevealedChange).toHaveBeenCalledTimes(0);
    });

    it('follows the form owner set through the `form` attribute', async () => {
      const { rerender } = render(PasswordFieldRootHost, {
        scenario: 'form-attr-change',
        defaultRevealed: true,
        formAttr: 'a',
      });
      const input = document.querySelector('input')!;

      await rerender({
        scenario: 'form-attr-change',
        defaultRevealed: true,
        formAttr: 'b',
      });

      await fireEvent.submit(document.querySelector('#a')!);
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(document.querySelector('#b')!);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('applies a submit after a toggle in the same click', async () => {
      const user = userEvent.setup();
      const changes: string[] = [];
      render(PasswordFieldRootHost, {
        scenario: 'form-toggle-then-submit',
        onChanges: (entry: string) => changes.push(entry),
      });

      const input = document.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'password');

      await user.click(screen.getByRole('button'));

      expect(changes).toEqual([`true ${REASONS.none}`, `false ${REASONS.formSubmit}`]);
      expect(input).toHaveAttribute('type', 'password');
      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
    });

    it('notifies a controlled parent of a submit after a reset it ignored in the same handler', async () => {
      const changes: string[] = [];
      render(PasswordFieldRootHost, {
        scenario: 'form-controlled-ignore-reset-then-submit',
        onChanges: (entry: string) => changes.push(entry),
      });

      const input = document.querySelector('input')!;
      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      input.form!.reset();
      input.form!.requestSubmit();
      await flushMicrotasks();

      expect(changes).toEqual([
        `true ${REASONS.none}`,
        `false ${REASONS.formReset}`,
        `false ${REASONS.formSubmit}`,
      ]);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('reports a submit while a controlled reveal is not applied yet', async () => {
      const changes: string[] = [];
      let applyReveal: (() => void) | undefined;
      render(PasswordFieldRootHost, {
        scenario: 'form-controlled-pending-reveal-submit',
        onChanges: (entry: string) => changes.push(entry),
        onApplyReveal: (fn: () => void) => {
          applyReveal = fn;
        },
      });

      const input = document.querySelector('input')!;
      await clickToggle();
      expect(applyReveal).not.toBe(undefined);
      expect(input).toHaveAttribute('type', 'password');

      await fireEvent.submit(input.form!);
      expect(changes).toEqual([`true ${REASONS.none}`, `false ${REASONS.formSubmit}`]);
    });

    it('hides the password on submit and restores it on reset when its portal container is moved into the form after it mounts', async () => {
      render(PasswordFieldRootHost, { scenario: 'form-portal-moved-into-form' });
      await flushMicrotasks();

      const input = document.querySelector('input')!;
      expect(input.form).toBe(document.querySelector('form'));

      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');

      await fireEvent.submit(input.form!);
      expect(input).toHaveAttribute('type', 'password');

      await clickToggle();
      expect(input).toHaveAttribute('type', 'text');
      await fireEvent.reset(input.form!);
      expect(input).toHaveAttribute('type', 'password');
    });
  });
});
