import os from 'node:os';
import path from 'node:path';
import { hydrate, unmount, type Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { PasswordFieldPreview as PasswordField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import PasswordFieldInputHost from '../__fixtures__/PasswordFieldInputHost.svelte';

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
        `svelte-base-ui-pwinput-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

function queryHideNativeRevealStyle() {
  return (
    Array.from(document.querySelectorAll('style')).find((element) =>
      element.textContent?.includes('.base-ui-hide-native-reveal::-ms-reveal{display:none}'),
    ) ?? null
  );
}

function removeHideNativeRevealStyles() {
  for (const el of Array.from(
    document.querySelectorAll('style[data-base-ui-hide-native-reveal]'),
  )) {
    el.remove();
  }
}

function fieldControlConformanceSuite(useBaseUiInput: boolean) {
  describe('Field integration', () => {
    it('is labeled by Field.Label', () => {
      render(PasswordFieldInputHost, {
        scenario: 'field-conformance-label',
        useBaseUiInput,
      });

      const input = document.querySelector('input')!;
      expect(input.id).not.toBe('');
      expect(screen.getByText('Label')).toHaveAttribute('for', input.id);
    });

    it('reflects the focused, filled, dirty and touched state', async () => {
      render(PasswordFieldInputHost, {
        scenario: 'field-conformance-state',
        useBaseUiInput,
      });

      const input = screen.getByTestId('control');
      expect(input).not.toHaveAttribute('data-focused');
      expect(input).not.toHaveAttribute('data-filled');
      expect(input).not.toHaveAttribute('data-dirty');

      input.focus();
      await fireEvent.focus(input);
      expect(input).toHaveAttribute('data-focused', '');

      await fireEvent.input(input, { target: { value: 'a' } });
      expect(input).toHaveAttribute('data-filled', '');
      expect(input).toHaveAttribute('data-dirty', '');
      expect(input).not.toHaveAttribute('data-touched');

      input.blur();
      await fireEvent.blur(input);
      expect(input).not.toHaveAttribute('data-focused');
      expect(input).toHaveAttribute('data-touched', '');
    });

    it('syncs focused state when autofocus is used with SSR', async () => {
      const ssr = await renderSsrToDom(PasswordFieldInputHost, {
        scenario: 'field-conformance-autofocus',
        useBaseUiInput,
        autofocus: true,
      });
      try {
        const control = screen.getByTestId('control') as HTMLInputElement;
        expect(control).toHaveAttribute('autofocus');
        control.focus();
        ssr.hydrateClient();
        await flushMicrotasks();

        expect(control).toHaveAttribute('data-focused', '');
      } finally {
        ssr.cleanup();
      }
    });

    it('reflects the validity', async () => {
      render(PasswordFieldInputHost, {
        scenario: 'field-conformance-validity',
        useBaseUiInput,
        required: true,
        fieldValidationMode: 'onChange',
      });

      const input = screen.getByTestId('control');
      await fireEvent.input(input, { target: { value: 'a' } });
      expect(input).toHaveAttribute('data-valid', '');

      await fireEvent.input(input, { target: { value: '' } });
      expect(input).toHaveAttribute('data-invalid', '');
      expect(input).not.toHaveAttribute('data-valid');
    });

    it('calls onValueChange with the new value', async () => {
      const onValueChange = vi.fn();
      render(PasswordFieldInputHost, {
        scenario: 'field-conformance-on-value-change',
        useBaseUiInput,
        onValueChange,
      });

      await fireEvent.input(document.querySelector('input')!, { target: { value: 'a' } });

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe('a');
    });

    it('is disabled by Field.Root', () => {
      render(PasswordFieldInputHost, {
        scenario: 'field-conformance-disabled',
        useBaseUiInput,
      });

      const input = screen.getByTestId('control');
      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('data-disabled', '');
    });
  });
}

describe('<PasswordField.Input />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(PasswordField.Input, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: PasswordField.Root,
    renderTag: 'input',
  }));

  fieldControlConformanceSuite(false);

  describe('with a Base UI Input render element', () => {
    fieldControlConformanceSuite(true);
  });

  it('passes the visibility to its state callbacks', async () => {
    render(PasswordFieldInputHost, { scenario: 'visibility-state-callback' });

    const input = document.querySelector('input')!;
    expect(input).toHaveClass('masked');
    expect(input).not.toHaveAttribute('data-revealed');

    await fireEvent.click(screen.getByRole('button'));

    expect(input).toHaveClass('revealed');
    expect(input).toHaveAttribute('data-revealed', '');
  });

  it("hides the browser's own reveal button on the input", () => {
    render(PasswordFieldInputHost, { scenario: 'defaults' });

    expect(document.querySelector('input')).toHaveClass('base-ui-hide-native-reveal');
    expect(queryHideNativeRevealStyle()).not.toBe(null);
  });

  it('respects CSPProvider disableStyleElements and nonce', () => {
    removeHideNativeRevealStyles();
    const { unmount: unmountDisabled } = render(PasswordFieldInputHost, {
      scenario: 'csp-disable-style',
      disableStyleElements: true,
    });
    expect(queryHideNativeRevealStyle()).toBe(null);
    unmountDisabled();

    removeHideNativeRevealStyles();
    render(PasswordFieldInputHost, {
      scenario: 'csp-disable-style',
      disableStyleElements: false,
      nonce: 'secret-nonce',
    });
    const styleEl = queryHideNativeRevealStyle();
    expect(styleEl).not.toBe(null);
    expect(styleEl?.getAttribute('nonce')).toBe('secret-nonce');
  });

  it('applies password-friendly defaults', () => {
    render(PasswordFieldInputHost, { scenario: 'defaults' });

    const input = document.querySelector('input')!;
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'current-password');
    expect(input).toHaveAttribute('autocapitalize', 'off');
    expect(input).toHaveAttribute('autocorrect', 'off');
    expect(input).toHaveAttribute('spellcheck', 'false');
  });

  it('allows overriding every default', () => {
    render(PasswordFieldInputHost, { scenario: 'overrides' });

    const input = document.querySelector('input')!;
    expect(input).toHaveAttribute('autocomplete', 'new-password');
    expect(input).toHaveAttribute('autocapitalize', 'on');
    expect(input).toHaveAttribute('autocorrect', 'on');
    expect(input).toHaveAttribute('spellcheck', 'true');
  });

  it('does not let a consumer-supplied type override the visibility-driven type', () => {
    render(PasswordFieldInputHost, { scenario: 'untyped-type-prop' });

    expect(document.querySelector('input')).toHaveAttribute('type', 'text');
  });

  it('renders type="password" on the server and follows the visibility after hydration', async () => {
    const ssr = await renderSsrToDom(PasswordFieldInputHost, {
      scenario: 'ssr-default-revealed',
    });

    try {
      const input = ssr.container.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'password');

      ssr.hydrateClient();
      await flushMicrotasks();

      expect(input).toHaveAttribute('type', 'text');
    } finally {
      ssr.cleanup();
    }
  });

  it('preserves a value populated before hydration and reveals it as text', async () => {
    const ssr = await renderSsrToDom(PasswordFieldInputHost, {
      scenario: 'ssr-default-revealed',
    });

    try {
      const input = ssr.container.querySelector('input')!;
      expect(input).toHaveAttribute('type', 'password');
      expect(input).toHaveAttribute('autocomplete', 'current-password');
      // Such as a password manager filling the input before the page hydrates.
      input.value = 'saved';

      ssr.hydrateClient();
      await flushMicrotasks();

      expect(input).toHaveValue('saved');
      expect(input).toHaveAttribute('type', 'text');
      expect(input).toHaveAttribute('autocomplete', 'off');
    } finally {
      ssr.cleanup();
    }
  });

  it('does not switch the type again when a changing attachment reattaches to the same input', async () => {
    render(PasswordFieldInputHost, { scenario: 'changing-attachment-same-input' });

    const input = document.querySelector('input')!;
    expect(input).toHaveAttribute('type', 'text');

    const previousTypes: Array<string | null> = [];
    const observer = new MutationObserver((records) => {
      records.forEach((record) => previousTypes.push(record.oldValue));
    });
    observer.observe(input, { attributeFilter: ['type'], attributeOldValue: true });
    onTestFinished(() => observer.disconnect());

    await fireEvent.input(input, { target: { value: 'a' } });
    await fireEvent.input(input, { target: { value: 'ab' } });
    await flushMicrotasks();

    expect(input.value).toBe('ab');
    expect(previousTypes).not.toContain('password');
  });

  it('makes a native input that replaces another one while revealed a password field first', async () => {
    const { rerender } = render(PasswordFieldInputHost, {
      scenario: 'replace-input-while-revealed',
      step: 0,
    });

    await fireEvent.click(screen.getByRole('button'));

    const firstInput = document.querySelector('input')!;
    expect(firstInput).toHaveAttribute('type', 'text');

    const types: Array<string | null> = [];
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.target !== firstInput) {
          types.push(record.oldValue);
        }
      });
    });
    observer.observe(document.body, {
      subtree: true,
      attributeFilter: ['type'],
      attributeOldValue: true,
    });
    onTestFinished(() => observer.disconnect());

    await rerender({ scenario: 'replace-input-while-revealed', step: 1 });
    await flushMicrotasks();

    const replacement = document.querySelector('input')!;
    expect(replacement).not.toBe(firstInput);
    expect(replacement).toHaveAttribute('type', 'text');
    expect(types).toContain('password');
  });

  it('turns autocomplete off while revealed and restores the hint when hidden again', async () => {
    render(PasswordFieldInputHost, { scenario: 'autocomplete-toggle' });

    const input = document.querySelector('input')!;
    const toggle = screen.getByRole('button');
    const autoCompletes = [input.getAttribute('autocomplete')];

    await fireEvent.click(toggle);
    autoCompletes.push(input.getAttribute('autocomplete'));

    await fireEvent.click(toggle);
    autoCompletes.push(input.getAttribute('autocomplete'));

    expect(autoCompletes).toEqual(['new-password', 'off', 'new-password']);
  });

  it('mounts as a password input and then follows the visibility', () => {
    let typeAtMount: string | undefined;
    render(PasswordFieldInputHost, {
      scenario: 'mount-as-password',
      onTypeAtMount: (type: string) => {
        typeAtMount = type;
      },
    });

    expect(typeAtMount).toBe('password');
    expect(document.querySelector('input')).toHaveAttribute('type', 'text');
  });

  it('sets data-disabled when the root is disabled', () => {
    render(PasswordFieldInputHost, { scenario: 'root-disabled' });

    expect(screen.getByTestId('input')).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('input')).toBeDisabled();
  });

  it('uses an id passed to the input for a label and points the toggle at it', () => {
    render(PasswordFieldInputHost, { scenario: 'input-id-label' });

    const input = document.querySelector('input')!;
    expect(input).toHaveAttribute('id', 'password');
    expect(document.querySelector('label')!.control).toBe(input);
    expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'password');
  });

  it('prefers an id passed to the input over the root id', () => {
    render(PasswordFieldInputHost, { scenario: 'input-id-over-root' });

    expect(document.querySelector('input')).toHaveAttribute('id', 'input-id');
    expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'input-id');
  });

  it('keeps an id set on the render element and points the toggle at it', async () => {
    render(PasswordFieldInputHost, { scenario: 'render-id' });
    await flushMicrotasks();

    expect(document.querySelector('input')).toHaveAttribute('id', 'actual');
    expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'actual');
  });

  it('supports a controlled value with onValueChange', async () => {
    const onValueChange = vi.fn();
    render(PasswordFieldInputHost, {
      scenario: 'controlled-value',
      onValueChange,
    });

    const input = document.querySelector('input')!;
    expect(input.value).toBe('');

    await fireEvent.input(input, { target: { value: 'secret' } });

    expect(onValueChange.mock.lastCall?.[0]).toBe('secret');
    expect(input.value).toBe('SECRET');
  });

  it('supports Svelte 5 bind:value', async () => {
    render(PasswordFieldInputHost, { scenario: 'bind-value' });

    const input = document.querySelector('input')!;
    await fireEvent.input(input, { target: { value: 'hunter2' } });

    expect(input.value).toBe('hunter2');
    expect(screen.getByTestId('bound-output')).toHaveTextContent('hunter2');
  });

  describe('Field integration (custom render)', () => {
    it('is labeled by Field.Label when the render element sets the id', async () => {
      render(PasswordFieldInputHost, { scenario: 'field-render-id' });
      await flushMicrotasks();

      expect(screen.getByLabelText('Password')).toHaveAttribute('id', 'actual');
      expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'actual');
    });

    it('validates once per edit when rendering a Base UI Input', async () => {
      const validate = vi.fn(() => null);
      render(PasswordFieldInputHost, {
        scenario: 'field-validate-once-base-input',
        validate,
      });

      const input = screen.getByTestId('input');
      expect(screen.getByLabelText('Password')).toBe(input);
      expect(validate).toHaveBeenCalledTimes(0);

      await fireEvent.input(input, { target: { value: 'a' } });

      expect(validate).toHaveBeenCalledTimes(1);
      expect(input).toHaveAttribute('data-dirty', '');
    });

    it("calls a controlled Base UI Input render element's onValueChange", async () => {
      const onValueChange = vi.fn();
      const validate = vi.fn(() => null);
      render(PasswordFieldInputHost, {
        scenario: 'field-controlled-base-input',
        validate,
        onValueChange,
      });

      const input = screen.getByTestId('input') as HTMLInputElement;
      expect(input).not.toHaveAttribute('data-dirty');

      await fireEvent.input(input, { target: { value: 'secret' } });

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.lastCall?.[0]).toBe('secret');
      expect(input.value).toBe('secret');
      expect(input).toHaveAttribute('data-dirty', '');
      expect(validate).toHaveBeenCalledTimes(1);
    });

    it('leaves a separate Field control in a render callback alone', async () => {
      const validatePassword = vi.fn(() => null);
      const onOtherValueChange = vi.fn();
      const validateOther = vi.fn(() => null);

      render(PasswordFieldInputHost, {
        scenario: 'field-separate-control-in-render',
        validate: validatePassword,
        validateOther,
        onOtherValueChange,
      });

      const other = screen.getByLabelText('Other') as HTMLInputElement;
      expect(other).toHaveAttribute('name', 'other');

      await fireEvent.input(other, { target: { value: 'a' } });
      expect(onOtherValueChange).toHaveBeenCalledTimes(1);
      expect(validateOther).toHaveBeenCalledTimes(1);

      await fireEvent.input(screen.getByTestId('password'), { target: { value: 'a' } });
      expect(validatePassword).toHaveBeenCalledTimes(1);
    });

    it('keeps an explicit id when rendering a Base UI Input', async () => {
      const { rerender } = render(PasswordFieldInputHost, {
        scenario: 'field-explicit-id-base-input',
        id: 'password',
      });

      const input = document.querySelector('input')!;
      const toggle = screen.getByRole('button');
      expect(input.id).toBe('password');
      expect(document.querySelector('label')!.control).toBe(input);
      expect(toggle.getAttribute('aria-controls')).toBe(input.id);

      await rerender({ scenario: 'field-explicit-id-base-input', id: 'new-password' });

      expect(input.id).toBe('new-password');
      expect(document.querySelector('label')!.control).toBe(input);
      expect(toggle.getAttribute('aria-controls')).toBe(input.id);
    });

    it('lets a render element show Field parts next to a Base UI Input', () => {
      render(PasswordFieldInputHost, { scenario: 'field-error-next-to-base-input' });

      expect(screen.getByTestId('error')).toHaveTextContent('Required');
    });

    it("passes the Field's state to the style callbacks of a Base UI Input in a render element", () => {
      render(PasswordFieldInputHost, { scenario: 'field-state-callback-base-input' });

      const input = document.querySelector('input')!;
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveClass('invalid');
    });

    it('keeps a Form error when an edit is canceled while rendering a Base UI Input', async () => {
      render(PasswordFieldInputHost, { scenario: 'form-error-canceled-base-input' });

      const input = document.querySelector('input')!;
      expect(screen.getByTestId('error')).toHaveTextContent('Incorrect password');

      await fireEvent.input(input, { target: { value: 'a' } });

      expect(screen.getByTestId('error')).toHaveTextContent('Incorrect password');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });
  });
});
