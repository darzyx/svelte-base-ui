import os from 'node:os';
import path from 'node:path';
import { hydrate, unmount, type Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { Field } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import FieldControlHost from './__fixtures__/FieldControlHost.svelte';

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
        `svelte-base-ui-fieldcontrol-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

describe('<Field.Control />', () => {
  describeConformance(Field.Control, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: Field.Root,
    renderTag: 'input',
  }));

  it('avoids rerendering for uncontrolled input changes', async () => {
    let renderCount = 0;

    render(FieldControlHost, {
      scenario: 'uncontrolled-render-count',
      onRenderCount: () => {
        renderCount += 1;
      },
    });

    const control = screen.getByTestId('control');
    const initialRenderCount = renderCount;

    await fireEvent.input(control, { target: { value: 'a' } });
    const afterFirstChange = renderCount;

    await fireEvent.input(control, { target: { value: 'ab' } });
    await fireEvent.input(control, { target: { value: 'abc' } });

    expect(renderCount).toBe(afterFirstChange);
    expect(afterFirstChange).toBeLessThanOrEqual(initialRenderCount + 1);
  });

  it('validates once when changed by the user', async () => {
    const validate = vi.fn((_value: unknown) => null);

    render(FieldControlHost, {
      scenario: 'validate-once-uncontrolled',
      validate,
    });

    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'a' } });

    expect(validate).toHaveBeenCalledTimes(1);
    expect(validate.mock.lastCall?.[0]).toBe('a');
  });

  it('validates once when a controlled value is changed by the user', async () => {
    const validate = vi.fn((_value: unknown) => null);

    render(FieldControlHost, {
      scenario: 'validate-once-controlled',
      validate,
    });

    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'a' } });

    expect(validate).toHaveBeenCalledTimes(1);
  });

  it('clears dirty state when a numeric controlled value returns to its initial value', async () => {
    render(FieldControlHost, { scenario: 'numeric-controlled-dirty' });

    const root = screen.getByTestId('root');
    const control = screen.getByRole('textbox');

    expect(root).not.toHaveAttribute('data-dirty');

    await fireEvent.input(control, { target: { value: '56' } });

    expect(root).toHaveAttribute('data-dirty', '');

    await fireEvent.input(control, { target: { value: '5' } });

    expect(root).not.toHaveAttribute('data-dirty');
  });

  it('syncs state and validates when the controlled value changes programmatically', async () => {
    const validate = vi.fn((_value: unknown) => null);

    render(FieldControlHost, {
      scenario: 'programmatic-controlled',
      validate,
    });

    await fireEvent.click(screen.getByRole('button'));

    const root = screen.getByTestId('root');

    expect(root).toHaveAttribute('data-filled', '');
    expect(root).toHaveAttribute('data-dirty', '');
    expect(validate).toHaveBeenCalledTimes(1);
    expect(validate.mock.lastCall?.[0]).toBe('external');
  });

  it('validates the final controlled value when it is normalized on blur', async () => {
    const validate = vi.fn((value: unknown) =>
      String(value).includes('@') ? null : 'Invalid email',
    );

    render(FieldControlHost, {
      scenario: 'blur-normalize',
      validate,
    });

    const control = screen.getByRole('textbox');
    await fireEvent.input(control, { target: { value: 'foo ' } });
    await fireEvent.blur(control);

    await flushMicrotasks();

    expect(validate.mock.lastCall?.[0]).toBe('foo');
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
  });

  it('keeps the final async validation when a controlled value is normalized on blur', async () => {
    const resolvers: Record<string, (value: string | null) => void> = {};
    const validate = vi.fn(
      (value: unknown) =>
        new Promise<string | null>((resolve) => {
          resolvers[String(value)] = resolve;
        }),
    );

    render(FieldControlHost, {
      scenario: 'blur-normalize',
      validate,
    });

    const control = screen.getByRole('textbox');
    await fireEvent.input(control, { target: { value: 'foo ' } });
    await fireEvent.blur(control);

    await flushMicrotasks();

    expect(validate).toHaveBeenCalledTimes(2);
    expect(validate.mock.lastCall?.[0]).toBe('foo');

    resolvers.foo('Invalid email');
    await flushMicrotasks();

    expect(screen.getByText('Invalid email')).toBeInTheDocument();

    resolvers['foo ']('Stale error');
    await flushMicrotasks();

    expect(screen.getByText('Invalid email')).toBeInTheDocument();
  });

  it('does not validate when a controlled value is reset to the initial value on blur', async () => {
    render(FieldControlHost, { scenario: 'blur-reset-initial' });

    const control = screen.getByRole('textbox');
    await fireEvent.input(control, { target: { value: 'foo' } });
    await fireEvent.blur(control);

    await flushMicrotasks();

    expect(screen.queryByText('Required')).toBe(null);
  });

  it('sets filled state on mount when the control is prefilled', () => {
    render(FieldControlHost, { scenario: 'prefilled-mount' });

    expect(screen.getByTestId('root')).toHaveAttribute('data-filled', '');
  });

  it('does not set filled state on mount for an empty controlled value', () => {
    render(FieldControlHost, { scenario: 'empty-controlled-mount' });

    expect(screen.getByTestId('root')).not.toHaveAttribute('data-filled');
  });

  it('clears filled state when a controlled control remounts empty', async () => {
    render(FieldControlHost, { scenario: 'controlled-remount-empty' });

    const root = screen.getByTestId('root');
    expect(root).toHaveAttribute('data-filled', '');

    await fireEvent.click(screen.getByRole('button'));

    expect(root).not.toHaveAttribute('data-filled');
  });

  it('clears filled state when an uncontrolled control remounts empty', async () => {
    render(FieldControlHost, { scenario: 'uncontrolled-remount-empty' });

    const root = screen.getByTestId('root');
    expect(root).toHaveAttribute('data-filled', '');

    await fireEvent.click(screen.getByRole('button'));

    expect(root).not.toHaveAttribute('data-filled');
  });

  it('forwards a changing defaultValue without warning', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const { rerender } = render(FieldControlHost, {
        scenario: 'changing-default-value',
        defaultValueProp: '',
      });

      const root = screen.getByTestId('root');
      expect(root).not.toHaveAttribute('data-filled');

      await rerender({ scenario: 'changing-default-value', defaultValueProp: 'value' });

      expect(screen.getByRole('textbox')).toHaveValue('value');
      expect(root).toHaveAttribute('data-filled', '');
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('keeps filled state from the edited value when defaultValue changes', async () => {
    const { rerender } = render(FieldControlHost, {
      scenario: 'changing-default-value',
      defaultValueProp: '',
    });

    const root = screen.getByTestId('root');
    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: 'typed' } });
    expect(root).toHaveAttribute('data-filled', '');

    await rerender({ scenario: 'changing-default-value', defaultValueProp: 'next' });
    await rerender({ scenario: 'changing-default-value', defaultValueProp: '' });

    expect(input).toHaveValue('typed');
    expect(root).toHaveAttribute('data-filled', '');
  });

  it('sets filled state from a controlled value on a custom element', () => {
    render(FieldControlHost, { scenario: 'custom-element-controlled' });

    expect(screen.getByTestId('root')).toHaveAttribute('data-filled', '');
  });

  it('does not validate when the change is canceled', async () => {
    const validate = vi.fn((_value: unknown) => null);

    render(FieldControlHost, {
      scenario: 'canceled-change',
      validate,
    });

    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'a' } });

    expect(validate).not.toHaveBeenCalled();
  });

  it('does not clear errors or validate when change is prevented', async () => {
    const validate = vi.fn((_value: unknown) => null);
    const handleValueChange = vi.fn((_value: string) => {});

    render(FieldControlHost, {
      scenario: 'prevented-change',
      validate,
      onValueChange: handleValueChange,
    });

    const control = screen.getByRole('textbox') as HTMLInputElement;
    control.addEventListener('input', (event) => event.preventDefault(), {
      capture: true,
      once: true,
    });
    await fireEvent.input(control, { cancelable: true, target: { value: 'a' } });

    expect(handleValueChange).toHaveBeenCalledTimes(1);
    expect(validate).not.toHaveBeenCalled();
    expect(screen.getByText('Server error')).toBeInTheDocument();
  });

  it('validates the latest value when Enter does not submit the form', async () => {
    const validate = vi.fn((_value: unknown) => null);

    render(FieldControlHost, {
      scenario: 'enter-latest-value',
      validate,
    });

    const control = screen.getByDisplayValue('a') as HTMLInputElement;
    control.focus();
    await fireEvent.keyDown(control, { key: 'Enter' });

    await waitFor(() => {
      expect(validate).toHaveBeenCalledTimes(1);
    });

    expect(validate.mock.lastCall?.[0]).toBe('');
  });

  it('validates when Enter is pressed outside a form', async () => {
    const validate = vi.fn((_value: unknown) => null);

    render(FieldControlHost, {
      scenario: 'enter-outside-form',
      validate,
    });

    const control = screen.getByRole('textbox');
    control.focus();
    await fireEvent.keyDown(control, { key: 'Enter' });

    expect(validate).toHaveBeenCalledTimes(1);
  });

  it('shows a required error when a prefilled value is cleared', async () => {
    render(FieldControlHost, { scenario: 'prefilled-cleared-required' });

    const control = screen.getByTestId('control');

    await fireEvent.input(control, { target: { value: '' } });

    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Required')).toBeInTheDocument();
  });

  describe('[data-focused]', () => {
    it('is removed when the focused control becomes disabled', async () => {
      const { rerender } = render(FieldControlHost, { scenario: 'focused-controls' });

      const control = screen.getByTestId('first');
      control.focus();
      await flushMicrotasks();

      expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
      expect(control).toHaveAttribute('data-focused', '');

      await rerender({ scenario: 'focused-controls', firstDisabled: true });

      expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
      expect(control).not.toHaveAttribute('data-focused');
      expect(screen.getByTestId('label')).not.toHaveAttribute('data-focused');
    });

    it('is removed when the field root becomes disabled', async () => {
      const { rerender } = render(FieldControlHost, { scenario: 'focused-root-disabled' });

      screen.getByTestId('control').focus();
      await flushMicrotasks();
      expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

      await rerender({ scenario: 'focused-root-disabled', rootDisabled: true });

      expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
    });

    it('can be re-acquired after the control is re-enabled', async () => {
      const { rerender } = render(FieldControlHost, { scenario: 'focused-controls' });

      const control = screen.getByTestId('first');
      control.focus();
      await flushMicrotasks();
      expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

      await rerender({ scenario: 'focused-controls', firstDisabled: true });
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');

      // Browsers move focus off a disabled control; jsdom leaves it as the active element.
      screen.getByTestId('outside').focus();

      await rerender({ scenario: 'focused-controls', firstDisabled: false });
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');

      control.focus();
      await flushMicrotasks();
      expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
    });

    it('is removed when the focused control unmounts', async () => {
      const { rerender } = render(FieldControlHost, { scenario: 'focused-controls' });

      screen.getByTestId('first').focus();
      await flushMicrotasks();

      expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

      await rerender({ scenario: 'focused-controls', firstMounted: false });

      expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
      expect(screen.getByTestId('label')).not.toHaveAttribute('data-focused');
    });
  });

  it('should sync focused state when autoFocus is used with SSR', async () => {
    const ssr = await renderSsrToDom(FieldControlHost, { scenario: 'ssr-autofocus' });
    try {
      const control = screen.getByRole('textbox') as HTMLInputElement;
      expect(control).toHaveAttribute('autofocus');

      // Simulate focused by browser before hydration
      control.focus();
      expect(control).toBe(document.activeElement);

      ssr.hydrateClient();
      await flushMicrotasks();

      expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
      expect(control).toHaveAttribute('data-focused', '');
      expect(screen.getByText('Name')).toHaveAttribute('data-focused', '');
    } finally {
      ssr.cleanup();
    }
  });

  describe('id', () => {
    it('updates the label association when the control is swapped', async () => {
      render(FieldControlHost, { scenario: 'swap-control-id' });

      expect(screen.getByRole('textbox')).toHaveAttribute('id', 'a');
      expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');

      await fireEvent.click(screen.getByRole('button'));

      expect(screen.getByRole('textbox')).toHaveAttribute('id', 'b');
      expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
    });
  });
});
