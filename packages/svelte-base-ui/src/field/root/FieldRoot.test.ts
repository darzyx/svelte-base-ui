import os from 'node:os';
import path from 'node:path';
import { hydrate, unmount, type Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Field, type FieldValidityState } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import FieldRootHost from './__fixtures__/FieldRootHost.svelte';
import FieldRootValidationHost from './__fixtures__/FieldRootValidationHost.svelte';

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
        `svelte-base-ui-fieldroot-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

describe('<Field.Root />', () => {
  describeConformance(Field.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  it('updates label association when replacing one control with another', async () => {
    render(FieldRootHost, { scenario: 'replace-control-label' });

    const label = screen.getByText('Label');
    expect(label).toHaveAttribute('for', 'control-a');

    await fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

    await waitFor(() => {
      expect(label).toHaveAttribute('for', 'control-b');
    });
  });

  it('drops a stale explicit id when an id-less control replaces the control that owned it', async () => {
    const { rerender } = render(FieldRootHost, {
      scenario: 'drop-stale-explicit-id',
      swapped: false,
    });

    const label = screen.getByText('Label');
    expect(label).toHaveAttribute('for', 'control');

    await rerender({ scenario: 'drop-stale-explicit-id', swapped: true });

    const control = screen.getByTestId('control');
    expect(control.id).not.toBe('control');
    expect(label).toHaveAttribute('for', control.id);
  });

  it('re-associates the label when a CheckboxGroup is replaced by another control', async () => {
    const { rerender } = render(FieldRootHost, {
      scenario: 'checkbox-group-replaced',
      multi: true,
    });

    // The group is named through `aria-labelledby`, so it suppresses `htmlFor` entirely.
    expect(screen.getByText('Answer')).not.toHaveAttribute('for');

    await rerender({ scenario: 'checkbox-group-replaced', multi: false });

    expect(screen.getByText('Answer')).toHaveAttribute('for', screen.getByTestId('control').id);
  });

  it('updates label associations when the control id changes', async () => {
    render(FieldRootHost, { scenario: 'control-id-changes' });

    const label = screen.getByText('Label');
    expect(label).toHaveAttribute('for', 'control-a');

    await fireEvent.click(screen.getByRole('button', { name: 'Change' }));

    await waitFor(() => {
      expect(label).toHaveAttribute('for', 'control-b');
    });
  });

  it('falls back to a generated id when the control id is removed', async () => {
    render(FieldRootHost, { scenario: 'control-id-removed' });

    const label = screen.getByText('Label');
    const control = screen.getByRole('textbox');

    expect(label).toHaveAttribute('for', 'control-a');
    expect(control).toHaveAttribute('id', 'control-a');

    await fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    const updatedId = screen.getByRole('textbox').id;

    expect(updatedId).not.toBe('');
    expect(updatedId).not.toBe('control-a');
    expect(label).toHaveAttribute('for', updatedId);
  });

  it('does not set `aria-labelledby` during SSR when Field.Label is absent', async () => {
    const ssr = await renderSsrToDom(FieldRootHost, { scenario: 'ssr-no-label' });
    try {
      expect(screen.getByTestId('trigger')).not.toHaveAttribute('aria-labelledby');
    } finally {
      ssr.cleanup();
    }
  });

  it('keeps `aria-labelledby` valid when toggling from Checkbox.Root to Select.Root after hydration', async () => {
    const ssr = await renderSsrToDom(FieldRootHost, { scenario: 'ssr-toggle-checkbox-select' });
    try {
      const label = screen.getByTestId('label');
      const checkbox = screen.getByTestId('checkbox');

      expect(label.id).not.toBe('');
      expect(checkbox).not.toHaveAttribute('aria-labelledby');

      ssr.hydrateClient();
      await waitFor(() => {
        expect(screen.getByTestId('checkbox')).toHaveAttribute('aria-labelledby', label.id);
      });

      await fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('aria-labelledby', label.id);

      await fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

      const checkboxAfterToggle = screen.getByTestId('checkbox');
      expect(checkboxAfterToggle).toHaveAttribute('aria-labelledby', label.id);
    } finally {
      ssr.cleanup();
    }
  });

  it('removes `aria-labelledby` when Field.Label is removed after hydration', async () => {
    const ssr = await renderSsrToDom(FieldRootHost, { scenario: 'ssr-remove-label' });
    try {
      const label = screen.getByTestId('label');
      const trigger = screen.getByTestId('trigger');

      expect(trigger).not.toHaveAttribute('aria-labelledby');

      ssr.hydrateClient();
      await waitFor(() => {
        expect(screen.getByTestId('trigger')).toHaveAttribute('aria-labelledby', label.id);
      });

      await fireEvent.click(screen.getByRole('button', { name: 'Remove Label' }));

      expect(screen.queryByTestId('label')).toBe(null);
      expect(screen.getByTestId('trigger')).not.toHaveAttribute('aria-labelledby');
    } finally {
      ssr.cleanup();
    }
  });

  describe('prop: disabled', () => {
    it('should add data-disabled style hook to all components', () => {
      render(FieldRootHost, { scenario: 'disabled-hooks' });

      expect(screen.getByTestId('field')).toHaveAttribute('data-disabled', '');
      expect(screen.getByTestId('control')).toHaveAttribute('data-disabled', '');
      expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', '');
      expect(screen.getByTestId('message')).toHaveAttribute('data-disabled', '');
    });

    it('keeps an explicitly invalid field marked invalid while disabled', () => {
      render(FieldRootHost, { scenario: 'disabled-explicit-invalid' });

      expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
      expect(screen.getByTestId('control')).toHaveAttribute('data-invalid', '');
      expect(screen.getByTestId('label')).toHaveAttribute('data-invalid', '');
      expect(screen.getByTestId('description')).toHaveAttribute('data-invalid', '');
      // It does not participate in native constraint validation.
      expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');
    });

    it('keeps a disabled field with form errors marked invalid', () => {
      render(FieldRootHost, { scenario: 'disabled-form-error' });

      const control = screen.getByTestId('control');
      expect(control).toHaveAttribute('data-invalid', '');
      expect(control).not.toHaveAttribute('aria-invalid');
    });
  });

  describe('prop: validate', () => {
    it('when not in <Form> the function does not run by default', async () => {
      const validateSpy = vi.fn((_value: unknown) => 'error');
      render(FieldRootValidationHost, { scenario: 'not-in-form', validate: validateSpy });

      const control = screen.getByRole('textbox');
      expect(screen.queryByText('error')).toBe(null);

      await fireEvent.focus(control);
      await fireEvent.input(control, { target: { value: 'abc' } });
      expect(validateSpy.mock.calls.length).toBe(0);
      expect(screen.queryByText('error')).toBe(null);

      await fireEvent.blur(control);
      expect(validateSpy.mock.calls.length).toBe(0);
      expect(screen.queryByText('error')).toBe(null);
    });

    it('runs after native validations', async () => {
      render(FieldRootValidationHost, { scenario: 'after-native' });

      expect(screen.queryByText('value missing')).toBe(null);
      expect(screen.queryByText('custom error')).toBe(null);

      const input = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.click(screen.getByText('submit'));
      expect(screen.queryByText('value missing')).not.toBe(null);
      expect(screen.queryByText('custom error')).toBe(null);

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: 'ab' } });
      expect(screen.queryByText('value missing')).toBe(null);
      expect(screen.queryByText('custom error')).not.toBe(null);

      await fireEvent.input(input, { target: { value: '' } });
      expect(screen.queryByText('value missing')).not.toBe(null);
    });

    it.each([
      { label: 'an empty array', validate: () => [] as string[] },
      { label: 'an undefined', validate: () => undefined },
      { label: 'an empty string', validate: () => '' },
      { label: 'an array of empty strings', validate: () => ['', ''] },
    ])('treats $label result as valid', async ({ validate }) => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

      render(FieldRootValidationHost, {
        scenario: 'valid-empty-result',
        validate,
        onSubmit,
      });

      const control = screen.getByTestId('control');
      await fireEvent.input(control, { target: { value: 'abc' } });

      expect(control).not.toHaveAttribute('aria-invalid');
      expect(control).not.toHaveAttribute('data-invalid');
      expect(screen.queryByTestId('error')).toBe(null);
      expect(control).toHaveProperty('validationMessage', '');

      await fireEvent.click(screen.getByText('submit'));

      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    describe('async validation pending state', () => {
      it.each(['onSubmit', 'onChange', 'onBlur'] as const)(
        'publishes neutral validity while a validator is in flight in %s mode',
        async (validationMode) => {
          let resolveValidate: ((value: string | null) => void) | undefined;
          const validate = vi.fn(
            (_value: unknown) =>
              new Promise<string | null>((resolve) => {
                resolveValidate = resolve;
              }),
          );

          render(FieldRootValidationHost, {
            scenario: 'async-pending-neutral',
            validationMode,
            validate,
          });

          const root = screen.getByTestId('root');
          const control = screen.getByTestId('control');

          await fireEvent.input(control, { target: { value: 'taken' } });
          if (validationMode === 'onBlur') {
            await fireEvent.blur(control);
          } else if (validationMode === 'onSubmit') {
            await fireEvent.click(screen.getByText('submit'));
          }

          expect(validate).toHaveBeenCalledTimes(1);
          expect(root).not.toHaveAttribute('data-valid');
          expect(root).not.toHaveAttribute('data-invalid');
          expect(control).not.toHaveAttribute('aria-invalid');
          expect(screen.queryByTestId('error')).toBe(null);

          resolveValidate?.('Username is taken');
          await flushMicrotasks();

          expect(root).toHaveAttribute('data-invalid', '');
          expect(control).toHaveAttribute('aria-invalid', 'true');
          expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
        },
      );

      it.each(['onChange', 'onBlur'] as const)(
        'retires a previously valid result to neutral while revalidating in %s mode',
        async (validationMode) => {
          const resolvers: Array<(value: string | null) => void> = [];
          const validate = vi.fn(
            (_value: unknown) =>
              new Promise<string | null>((resolve) => {
                resolvers.push(resolve);
              }),
          );

          render(FieldRootValidationHost, {
            scenario: 'async-retire-valid',
            validationMode,
            validate,
          });

          const root = screen.getByTestId('root');
          const control = screen.getByTestId('control');

          await fireEvent.input(control, { target: { value: 'good' } });
          if (validationMode === 'onBlur') {
            await fireEvent.blur(control);
          }

          resolvers[0](null);
          await flushMicrotasks();

          expect(root).toHaveAttribute('data-valid', '');

          if (validationMode === 'onBlur') {
            await fireEvent.focus(control);
            await fireEvent.blur(control);
          } else {
            await fireEvent.input(control, { target: { value: 'taken' } });
          }

          expect(root).not.toHaveAttribute('data-valid');
          expect(root).not.toHaveAttribute('data-invalid');

          resolvers[1]('Username is taken');
          await flushMicrotasks();

          expect(root).toHaveAttribute('data-invalid', '');
          expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
        },
      );

      it.each(['onChange', 'onBlur'] as const)(
        'keeps a previously resolved error while revalidating in %s mode',
        async (validationMode) => {
          const resolvers: Array<(value: string | null) => void> = [];
          const validate = vi.fn(
            (_value: unknown) =>
              new Promise<string | null>((resolve) => {
                resolvers.push(resolve);
              }),
          );
          const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

          render(FieldRootValidationHost, {
            scenario: 'async-keep-error',
            validationMode,
            validate,
            onSubmit,
          });

          const root = screen.getByTestId('root');
          const control = screen.getByTestId('control');

          await fireEvent.input(control, { target: { value: 'taken' } });
          if (validationMode === 'onBlur') {
            await fireEvent.blur(control);
          }

          resolvers[0]('Username is taken');
          await flushMicrotasks();

          expect(root).toHaveAttribute('data-invalid', '');

          if (validationMode === 'onBlur') {
            await fireEvent.focus(control);
            await fireEvent.blur(control);
          } else {
            await fireEvent.input(control, { target: { value: 'taken2' } });
          }

          expect(root).toHaveAttribute('data-invalid', '');
          expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');

          await fireEvent.click(screen.getByText('submit'));
          expect(onSubmit).not.toHaveBeenCalled();

          resolvers[resolvers.length - 1](null);
          await flushMicrotasks();

          expect(root).not.toHaveAttribute('data-invalid');
          expect(screen.queryByTestId('error')).toBe(null);
        },
      );

      it('retires a stale native error to neutral once the constraint passes again', async () => {
        const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
        const resolvers: Array<(value: string | null) => void> = [];
        const validate = vi.fn(
          (_value: unknown) =>
            new Promise<string | null>((resolve) => {
              resolvers.push(resolve);
            }),
        );

        render(FieldRootValidationHost, {
          scenario: 'async-retire-stale-native',
          validate,
          onSubmit,
        });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');

        await fireEvent.input(control, { target: { value: 'nope' } });

        resolvers[resolvers.length - 1](null);
        await flushMicrotasks();

        expect(root).toHaveAttribute('data-invalid', '');

        await fireEvent.input(control, { target: { value: 'name@example.com' } });

        expect(root).not.toHaveAttribute('data-invalid');
        expect(root).not.toHaveAttribute('data-valid');
        expect(screen.queryByTestId('error')).toBe(null);

        await fireEvent.click(screen.getByText('submit'));
        expect(onSubmit).toHaveBeenCalledTimes(1);

        resolvers[resolvers.length - 1](null);
        await flushMicrotasks();

        expect(root).toHaveAttribute('data-valid', '');
      });

      it.each(['onSubmit', 'onChange', 'onBlur'] as const)(
        'keeps a native constraint failure published while the validator is in flight in %s mode',
        async (validationMode) => {
          const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
          const validate = vi.fn((_value: unknown) => new Promise<string | null>(() => {}));

          render(FieldRootValidationHost, {
            scenario: 'async-keep-native-failure',
            validationMode,
            validate,
            onSubmit,
          });

          await fireEvent.click(screen.getByText('submit'));

          expect(validate).toHaveBeenCalledTimes(validationMode === 'onBlur' ? 0 : 1);
          expect(onSubmit).not.toHaveBeenCalled();
          expect(screen.getByTestId('root')).toHaveAttribute('data-invalid', '');
          expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

          await flushMicrotasks();
        },
      );

      it('retires a resolved async error to neutral while revalidating in onSubmit mode', async () => {
        const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
        const resolvers: Array<(value: string | null) => void> = [];
        const validate = vi.fn(
          (_value: unknown) =>
            new Promise<string | null>((resolve) => {
              resolvers.push(resolve);
            }),
        );

        render(FieldRootValidationHost, {
          scenario: 'async-retire-onsubmit',
          validate,
          onSubmit,
        });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');

        await fireEvent.click(screen.getByText('submit'));

        resolvers[0]('Username is taken');
        await flushMicrotasks();

        expect(root).toHaveAttribute('data-invalid', '');

        await fireEvent.click(screen.getByText('submit'));

        expect(onSubmit).toHaveBeenCalledTimes(2);
        expect(root).not.toHaveAttribute('data-valid');
        expect(root).not.toHaveAttribute('data-invalid');
        expect(control).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);

        resolvers[1](null);
        await flushMicrotasks();

        expect(root).toHaveAttribute('data-valid', '');
        expect(screen.queryByTestId('error')).toBe(null);
      });
    });

    it('accepts synchronous and async validators with no return value', () => {
      render(FieldRootValidationHost, { scenario: 'void-validators' });

      expect(screen.getByTestId('sync')).toBeInTheDocument();
      expect(screen.getByTestId('async')).toBeInTheDocument();
    });

    it('should apply aria-invalid prop to control once validation finishes', async () => {
      render(FieldRootValidationHost, { scenario: 'aria-invalid-after-validate' });

      const control = screen.getByRole('textbox');
      expect(control).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(screen.getByText('submit'));
      expect(control).toHaveAttribute('aria-invalid', 'true');
    });

    it('receives all form values as the 2nd argument', async () => {
      const validateSpy = vi.fn((_value: unknown, _formValues?: Record<string, any>) => null);
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

      render(FieldRootValidationHost, {
        scenario: 'all-form-values',
        validate: validateSpy,
        onSubmit,
      });

      await fireEvent.click(screen.getByText('submit'));

      expect(validateSpy.mock.calls.length).toBe(1);
      expect(validateSpy.mock.calls[0][1]).toEqual({
        checkbox: true,
        'checkbox-group': ['apple', 'banana'],
        input: 'https://base-ui.com',
        'number-field': 13,
        'radio-group': 'cats',
        select: 'sans',
        slider: 12,
        'range-slider': [25, 70],
        switch: false,
      });
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('unmounted fields are excluded from the validate fn', async () => {
      const validateSpy = vi.fn((_value: unknown, _formValues?: Record<string, any>) => null);
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

      render(FieldRootValidationHost, {
        scenario: 'unmounted-excluded',
        validate: validateSpy,
        onSubmit,
      });

      await fireEvent.click(screen.getByText('submit'));

      expect(validateSpy.mock.calls.length).toBe(1);
      expect(validateSpy.mock.calls[0][1]).toEqual({
        input1: 'one',
        input2: 'two',
      });

      await fireEvent.click(screen.getByRole('checkbox'));
      await fireEvent.click(screen.getByText('submit'));

      expect(validateSpy.mock.calls.length).toBe(2);
      expect(validateSpy.mock.lastCall?.[1]).toEqual({
        input2: 'two',
      });
      expect(onSubmit).toHaveBeenCalledTimes(2);
    });

    it('submits the replacement control value when swapping field-aware controls', async () => {
      const handleSubmit = vi.fn((_values: Record<string, any>) => {});

      render(FieldRootValidationHost, {
        scenario: 'swap-field-aware-controls',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ value: 'sans' });

      await fireEvent.click(screen.getByText('Toggle'));
      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(2);
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ value: 12 });
    });

    it('excludes registration-gated controls from onFormSubmit when their field name is removed', async () => {
      const handleSubmit = vi.fn((_values: Record<string, any>) => {});

      render(FieldRootValidationHost, {
        scenario: 'clear-field-name-group',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });

      await fireEvent.click(screen.getByText('Clear name'));
      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit).toHaveBeenCalledTimes(2);
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
    });

    it('uses the Field.Control name for form submission and form validation values', async () => {
      const handleSubmit = vi.fn((_values: Record<string, any>) => {});
      const validate = vi.fn((_value: unknown, _formValues?: Record<string, any>) => null);

      render(FieldRootValidationHost, {
        scenario: 'control-name-form-values',
        onFormSubmit: handleSubmit,
        validate,
      });

      await fireEvent.click(screen.getByText('submit'));

      expect(validate.mock.lastCall?.[1]).toEqual({
        email: 'one@example.com',
        confirmEmail: 'one@example.com',
      });
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({
        email: 'one@example.com',
        confirmEmail: 'one@example.com',
      });
    });

    it('updates the Field.Control name fallback when the name changes', async () => {
      const handleSubmit = vi.fn((_values: Record<string, any>) => {});

      render(FieldRootValidationHost, {
        scenario: 'control-name-changes',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ email: 'one@example.com' });

      await fireEvent.click(screen.getByText('Change name'));
      await fireEvent.click(screen.getByText('submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({
        alternateEmail: 'one@example.com',
      });

      await fireEvent.click(screen.getByText('Clear name'));
      await fireEvent.click(screen.getByText('submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
    });

    it('uses the Field.Control name fallback when the Field.Root name is removed', async () => {
      render(FieldRootValidationHost, { scenario: 'root-name-removed-fallback' });

      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('default-error')).toBe(null);

      await fireEvent.click(screen.getByText('Clear root name'));

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByTestId('default-error')).toHaveTextContent('Email is already taken');
    });

    it('updates field-aware control name fallbacks when the name changes', async () => {
      const handleSubmit = vi.fn((_values: Record<string, any>) => {});

      render(FieldRootValidationHost, {
        scenario: 'numberfield-name-changes',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ quantity: 13 });

      await fireEvent.click(screen.getByText('Change name'));
      await fireEvent.click(screen.getByText('submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ amount: 13 });

      await fireEvent.click(screen.getByText('Clear name'));
      await fireEvent.click(screen.getByText('submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
    });
  });

  describe('prop: validationMode', () => {
    describe('onSubmit', () => {
      it('should validate the field on submit', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onsubmit' });

        expect(screen.queryByText('error')).toBe(null);

        await fireEvent.click(screen.getByText('submit'));
        expect(screen.queryByText('error')).not.toBe(null);
      });

      it('revalidates on change', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onsubmit-revalidate' });

        const control = screen.getByRole('textbox') as HTMLInputElement;
        expect(screen.queryByTestId('error')).toBe(null);

        await fireEvent.click(screen.getByText('submit'));
        expect(screen.queryByTestId('error')).not.toBe(null);

        await fireEvent.input(control, { target: { value: 'http://example' } });
        expect(screen.queryByTestId('error')).toBe(null);
      });
    });

    describe('onChange', () => {
      it('validates the field on change', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onchange' });

        const control = screen.getByRole('textbox') as HTMLInputElement;
        expect(screen.queryByText('error')).toBe(null);

        await fireEvent.input(control, { target: { value: 't' } });

        expect(control).toHaveAttribute('data-invalid', '');
        expect(control).toHaveAttribute('aria-invalid', 'true');
      });
    });

    describe('onBlur', () => {
      it('validates the field on blur', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onblur' });

        const control = screen.getByRole('textbox') as HTMLInputElement;
        expect(screen.queryByText('error')).toBe(null);

        await fireEvent.input(control, { target: { value: 't' } });
        expect(control).not.toHaveAttribute('data-invalid');

        await fireEvent.blur(control);
        expect(control).toHaveAttribute('data-invalid', '');
        expect(control).toHaveAttribute('aria-invalid', 'true');
      });

      it('should not mark invalid if `valueMissing` is the only error and not yet dirtied', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onblur-required' });

        const control = screen.getByTestId('control');
        await fireEvent.focus(control);
        await fireEvent.blur(control);

        expect(control).not.toHaveAttribute('data-invalid');
        expect(control).not.toHaveAttribute('aria-invalid');
      });

      it('does not publish errors while `valueMissing` is suppressed', async () => {
        let latestValidity: FieldValidityState | null = null;
        render(FieldRootValidationHost, {
          scenario: 'mode-onblur-suppressed-validity',
          onValidity: (state: FieldValidityState) => {
            latestValidity = state;
          },
        });

        const control = screen.getByTestId('control');
        await fireEvent.focus(control);
        await fireEvent.blur(control);

        expect(latestValidity!.validity.valid).toBe(true);
        expect(latestValidity!.errors).toEqual([]);
        expect(latestValidity!.error).toBe('');
      });

      it('should mark invalid if `valueMissing` is the only error and dirtied', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onblur-required' });

        const control = screen.getByTestId('control');
        await fireEvent.focus(control);
        await fireEvent.input(control, { target: { value: 'a' } });
        await fireEvent.input(control, { target: { value: '' } });
        await fireEvent.blur(control);

        expect(control).toHaveAttribute('data-invalid', '');
        expect(control).toHaveAttribute('aria-invalid', 'true');
      });

      it('supports async validation', async () => {
        render(FieldRootValidationHost, {
          scenario: 'mode-onblur-async',
          validationMode: 'onBlur',
          validate: () => Promise.resolve('error'),
        });

        const control = screen.getByRole('textbox');
        expect(screen.queryByText('error')).toBe(null);

        await fireEvent.focus(control);
        await fireEvent.blur(control);
        await flushMicrotasks();

        await waitFor(() => {
          expect(screen.queryByText('error')).not.toBe(null);
        });
      });

      it('ignores stale async validation results', async () => {
        const resolvers: Record<string, (value: string | null) => void> = {};
        const validate = vi.fn((value: unknown) => {
          return new Promise<string | null>((resolve) => {
            resolvers[value as string] = resolve;
          });
        });

        render(FieldRootValidationHost, {
          scenario: 'mode-onblur-async',
          validationMode: 'onChange',
          validate,
        });

        const control = screen.getByRole('textbox') as HTMLInputElement;

        await fireEvent.input(control, { target: { value: 'old' } });
        await fireEvent.input(control, { target: { value: 'new' } });

        resolvers.new(null);
        await flushMicrotasks();

        expect(screen.queryByText('old error')).toBe(null);
        expect(control).not.toHaveAttribute('aria-invalid');

        resolvers.old('old error');
        await flushMicrotasks();

        expect(screen.queryByText('old error')).toBe(null);
        expect(control).not.toHaveAttribute('aria-invalid');
      });

      it('should apply [data-field] style hooks to field components', async () => {
        render(FieldRootValidationHost, { scenario: 'mode-onblur-style-hooks' });

        const control = screen.getByTestId('control') as HTMLInputElement;
        const label = screen.getByTestId('label');
        const description = screen.getByTestId('description');
        let error = screen.queryByTestId('error');

        expect(control).not.toHaveAttribute('data-valid');
        expect(label).not.toHaveAttribute('data-valid');
        expect(description).not.toHaveAttribute('data-valid');
        expect(error).toBe(null);

        await fireEvent.focus(control);
        await fireEvent.input(control, { target: { value: 'a' } });
        await fireEvent.input(control, { target: { value: '' } });
        await fireEvent.blur(control);

        error = screen.getByTestId('error');

        expect(control).toHaveAttribute('data-invalid', '');
        expect(label).toHaveAttribute('data-invalid', '');
        expect(description).toHaveAttribute('data-invalid', '');
        expect(error).toHaveAttribute('data-invalid', '');

        control.value = 'value';
        await fireEvent.focus(control);
        await fireEvent.blur(control);

        error = screen.queryByTestId('error');

        expect(control).toHaveAttribute('data-valid', '');
        expect(label).toHaveAttribute('data-valid', '');
        expect(description).toHaveAttribute('data-valid', '');
        expect(error).toBe(null);
      });

      describe('revalidation', () => {
        it('revalidates on change for `valueMissing`', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-reval-missing' });

          const control = screen.getByRole('textbox');
          expect(screen.queryByText('error')).toBe(null);

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 't' } });
          await fireEvent.blur(control);

          expect(control).not.toHaveAttribute('aria-invalid', 'true');

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: '' } });
          await fireEvent.blur(control);

          expect(control).toHaveAttribute('aria-invalid');
        });

        it('handles both `required` and `typeMismatch`', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-reval-email' });

          const control = screen.getByRole('textbox');
          expect(screen.queryByTestId('error')).toBe(null);

          await fireEvent.focus(control);
          await fireEvent.blur(control);
          expect(control).not.toHaveAttribute('aria-invalid');

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 'tt' } });
          await fireEvent.blur(control);
          expect(control).toHaveAttribute('aria-invalid', 'true');

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: '' } });
          await fireEvent.blur(control);
          expect(control).toHaveAttribute('aria-invalid', 'true');

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 'email@email.com' } });
          await fireEvent.blur(control);
          expect(control).not.toHaveAttribute('aria-invalid');
        });

        it('revalidates on change when clearing a type mismatch leaves only `valueMissing`', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-reval-type-to-missing' });

          const control = screen.getByTestId('control');

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 'invalid' } });
          await fireEvent.blur(control);

          expect(screen.getByTestId('type-error')).not.toBe(null);
          expect(screen.queryByTestId('required-error')).toBe(null);

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: '' } });

          expect(screen.queryByTestId('type-error')).toBe(null);
          expect(screen.getByTestId('required-error')).not.toBe(null);
        });

        it('clears valueMissing on change but defers other native errors like typeMismatch until blur when both are active', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-reval-defer-type' });

          const control = screen.getByTestId('control');

          await fireEvent.focus(control);
          await fireEvent.blur(control);
          expect(control).not.toHaveAttribute('aria-invalid', 'true');
          expect(screen.queryByTestId('error')).toBe(null);

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 'a' } });
          await fireEvent.input(control, { target: { value: '' } });
          await fireEvent.blur(control);

          expect(control).toHaveAttribute('aria-invalid', 'true');
          expect(screen.getByTestId('error')).not.toBe(null);

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 't' } });

          expect(control).not.toHaveAttribute('aria-invalid', 'true');
          expect(screen.queryByTestId('error')).toBe(null);

          await fireEvent.blur(control);

          expect(control).toHaveAttribute('aria-invalid', 'true');
          expect(screen.getByTestId('error')).not.toBe(null);
          expect(screen.getByTestId('error').textContent).not.toBe('');

          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 'test@example.com' } });

          expect(control).not.toHaveAttribute('aria-invalid', 'true');
          expect(screen.queryByTestId('error')).toBe(null);

          await fireEvent.blur(control);

          expect(control).not.toHaveAttribute('aria-invalid', 'true');
          expect(screen.queryByTestId('error')).toBe(null);
        });
      });

      describe('computed validity state', () => {
        it('should not mark field as invalid for valueMissing if not dirty', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-required' });

          const control = screen.getByTestId('control');
          await fireEvent.focus(control);
          await fireEvent.blur(control);

          expect(control).not.toHaveAttribute('data-invalid');
          expect(control).not.toHaveAttribute('aria-invalid');
        });

        it('should mark field as invalid for valueMissing if dirty', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-required' });

          const control = screen.getByTestId('control');
          await fireEvent.focus(control);
          await fireEvent.input(control, { target: { value: 'a' } });
          await fireEvent.input(control, { target: { value: '' } });
          await fireEvent.blur(control);

          expect(control).toHaveAttribute('data-invalid', '');
          expect(control).toHaveAttribute('aria-invalid', 'true');
        });

        it('should mark field as invalid for other errors (e.g., typeMismatch) even if not dirty', async () => {
          render(FieldRootValidationHost, { scenario: 'mode-onblur-computed-type' });

          const control = screen.getByTestId('control');
          await fireEvent.focus(control);
          await fireEvent.blur(control);

          expect(control).toHaveAttribute('data-invalid', '');
          expect(control).toHaveAttribute('aria-invalid', 'true');
        });
      });
    });
  });

  describe('prop: validateDebounceTime', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should debounce validation', async () => {
      render(FieldRootValidationHost, { scenario: 'debounce-control' });

      const control = screen.getByRole('textbox') as HTMLInputElement;
      expect(screen.queryByText('error')).toBe(null);

      await fireEvent.input(control, { target: { value: 't' } });
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(99);

      await fireEvent.input(control, { target: { value: 'te' } });
      await vi.advanceTimersByTimeAsync(99);
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(1);
      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByText('error')).not.toBe(null);
    });

    it('should debounce validation for field-aware controls', async () => {
      const validate = vi.fn((value: unknown) => (value ? 'error' : null));

      render(FieldRootValidationHost, { scenario: 'debounce-checkbox', validate });

      const control = screen.getByRole('checkbox');
      await fireEvent.click(control);

      expect(validate).not.toHaveBeenCalled();
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(99);

      expect(validate).not.toHaveBeenCalled();
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(1);

      expect(validate).toHaveBeenCalledTimes(1);
      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByText('error')).not.toBe(null);
    });

    it('should debounce validation for radio groups', async () => {
      const validate = vi.fn((value: unknown) => (value === 'b' ? 'error' : null));

      render(FieldRootValidationHost, { scenario: 'debounce-radiogroup', validate });

      const control = screen.getByRole('radiogroup');
      await fireEvent.click(screen.getByTestId('item-b'));

      expect(validate).not.toHaveBeenCalled();
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(99);

      expect(validate).not.toHaveBeenCalled();
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(1);

      expect(validate).toHaveBeenCalledTimes(1);
      expect(validate.mock.lastCall?.[0]).toBe('b');
      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByText('error')).not.toBe(null);
    });

    it('drops a pending debounced validation when the control unmounts', async () => {
      const validate = vi.fn((_value: unknown) => 'error');

      render(FieldRootValidationHost, { scenario: 'debounce-unmount', validate });

      await fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });
      await vi.advanceTimersByTimeAsync(99);
      await fireEvent.click(screen.getByText('unmount'));
      await vi.advanceTimersByTimeAsync(100);

      expect(validate).not.toHaveBeenCalled();
      expect(screen.queryByTestId('error')).toBe(null);
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
    });

    it('ignores async validation results superseded during debounce', async () => {
      const resolvers: Record<string, (value: string | null) => void> = {};
      const validate = vi.fn((value: unknown) => {
        return new Promise<string | null>((resolve) => {
          resolvers[value as string] = resolve;
        });
      });

      render(FieldRootValidationHost, { scenario: 'debounce-superseded-async', validate });

      const control = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.input(control, { target: { value: 'old' } });
      await vi.advanceTimersByTimeAsync(100);

      expect(validate.mock.lastCall?.[0]).toBe('old');

      await fireEvent.input(control, { target: { value: 'new' } });

      resolvers.old('old error');
      await flushMicrotasks();

      expect(screen.queryByText('old error')).toBe(null);
      expect(control).not.toHaveAttribute('aria-invalid');

      await vi.advanceTimersByTimeAsync(100);

      resolvers.new(null);
      await flushMicrotasks();

      expect(validate.mock.lastCall?.[0]).toBe('new');
      expect(screen.queryByText('old error')).toBe(null);
      expect(control).not.toHaveAttribute('aria-invalid');
    });

    it('drops an in-flight async validation when the control unmounts', async () => {
      let resolveValidate: ((value: string | null) => void) | undefined;
      const validate = vi.fn(
        (_value: unknown) =>
          new Promise<string | null>((resolve) => {
            resolveValidate = resolve;
          }),
      );

      render(FieldRootValidationHost, { scenario: 'debounce-inflight-unmount', validate });

      await fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });
      expect(validate).toHaveBeenCalledTimes(1);

      await fireEvent.click(screen.getByText('unmount'));

      resolveValidate?.('error');
      await flushMicrotasks();

      expect(screen.queryByTestId('error')).toBe(null);
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
    });

    it('keeps the published error when async validation rejects', async () => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      let commitFn: ((value: unknown) => Promise<void> | void) | undefined;

      let calls = 0;
      const validate = async () => {
        calls += 1;
        if (calls === 2) {
          throw new Error('network');
        }
        return 'Username is taken';
      };

      render(FieldRootValidationHost, {
        scenario: 'debounce-reject-keeps-error',
        validate,
        onSubmit,
        onCommit: (fn: (value: unknown) => Promise<void> | void) => {
          commitFn = fn;
        },
      });

      const control = screen.getByTestId('control');

      await fireEvent.focus(control);
      await fireEvent.input(control, { target: { value: 'taken' } });
      await fireEvent.blur(control);
      await flushMicrotasks();

      expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');

      await expect(commitFn?.('taken')).rejects.toThrow('network');

      expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
      expect(control).toHaveAttribute('aria-invalid', 'true');

      await fireEvent.click(screen.getByText('submit'));
      await flushMicrotasks();

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('drops a pending validation when another field-aware control takes ownership', async () => {
      const validate = vi.fn((_value: unknown) => 'error');

      render(FieldRootValidationHost, { scenario: 'debounce-takeover-switch', validate });

      await fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });
      await vi.advanceTimersByTimeAsync(99);
      await fireEvent.click(screen.getByText('add switch'));
      await vi.advanceTimersByTimeAsync(100);

      expect(validate).not.toHaveBeenCalled();
      expect(screen.queryByTestId('error')).toBe(null);
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
    });

    it('keeps a pending debounce armed across the first registration', async () => {
      const validate = vi.fn((_value: unknown) => 'error');

      render(FieldRootValidationHost, { scenario: 'debounce-first-reg', validate });

      await fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });
      await vi.advanceTimersByTimeAsync(100);

      expect(validate).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('error')).toHaveTextContent('error');
    });
  });

  describe('custom validity ownership', () => {
    it('keeps a message set outside the field when submitting', async () => {
      const onFormSubmit = vi.fn((_values: Record<string, any>) => {});

      render(FieldRootValidationHost, {
        scenario: 'custom-validity-submit',
        onFormSubmit,
      });

      const control = screen.getByTestId('control') as HTMLInputElement;
      control.setCustomValidity('external error');

      await fireEvent.click(screen.getByText('submit'));

      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(control.validationMessage).toBe('external error');
      expect(screen.getByTestId('error')).toHaveTextContent('external error');
    });

    it('keeps a message set outside the field when validating on change', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-onchange' });

      const control = screen.getByTestId('control') as HTMLInputElement;
      control.setCustomValidity('external error');

      await fireEvent.input(control, { target: { value: 'abc' } });

      expect(control.validationMessage).toBe('external error');
      expect(control).toHaveAttribute('data-invalid', '');
      expect(screen.getByTestId('error')).toHaveTextContent('external error');
    });

    it('keeps a message set outside the field when revalidating on change', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-reval' });

      const control = screen.getByTestId('control') as HTMLInputElement;

      await fireEvent.focus(control);
      await fireEvent.input(control, { target: { value: 'a' } });
      await fireEvent.input(control, { target: { value: '' } });
      await fireEvent.blur(control);
      expect(control).toHaveAttribute('data-invalid', '');

      control.setCustomValidity('external error');
      await fireEvent.input(control, { target: { value: 'abc' } });

      expect(control.validationMessage).toBe('external error');
      expect(control).toHaveAttribute('data-invalid', '');
      expect(screen.getByTestId('error')).toHaveTextContent('external error');
    });

    it('keeps other native errors deferred while a message set outside the field survives', async () => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});

      render(FieldRootValidationHost, {
        scenario: 'custom-validity-defer-native',
        onValidity: handleValidity,
      });

      const control = screen.getByRole('textbox') as HTMLInputElement;

      await fireEvent.focus(control);
      await fireEvent.input(control, { target: { value: 'a' } });
      await fireEvent.input(control, { target: { value: '' } });
      await fireEvent.blur(control);
      expect(control).toHaveAttribute('data-invalid', '');

      control.setCustomValidity('external error');
      await fireEvent.input(control, { target: { value: 'abc' } });

      expect(screen.queryByTestId('type-mismatch')).toBe(null);
      expect(handleValidity.mock.lastCall?.[0].validity.typeMismatch).toBe(false);
      expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
      expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
      expect(handleValidity.mock.lastCall?.[0].errors).toEqual(['external error']);
    });

    it('clears the message it set itself', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-clears-own' });

      const control = screen.getByTestId('control') as HTMLInputElement;

      await fireEvent.input(control, { target: { value: 'bad' } });
      expect(control.validationMessage).toBe('custom error\nmore');

      await fireEvent.input(control, { target: { value: 'good' } });
      expect(control.validationMessage).toBe('');
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('restores a message its own one displaced', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-restores' });

      const control = screen.getByTestId('control') as HTMLInputElement;
      control.setCustomValidity('external error');

      await fireEvent.input(control, { target: { value: 'bad' } });
      expect(control.validationMessage).toBe('custom error');

      await fireEvent.input(control, { target: { value: 'good' } });
      expect(control.validationMessage).toBe('external error');
      expect(screen.getByTestId('error')).toHaveTextContent('external error');
    });

    it('does not restore a message that was withdrawn while its own one was installed', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-restores' });

      const control = screen.getByTestId('control') as HTMLInputElement;
      control.setCustomValidity('external error');

      await fireEvent.input(control, { target: { value: 'bad' } });
      expect(control.validationMessage).toBe('custom error');

      control.setCustomValidity('');

      await fireEvent.input(control, { target: { value: 'good' } });
      expect(control.validationMessage).toBe('');
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('clears its own message on an input that became disabled', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-disabled-input' });

      const control = screen.getByTestId('control') as HTMLInputElement;

      await fireEvent.click(screen.getByText('validate'));
      expect(control.validationMessage).toBe('custom error');

      await fireEvent.click(screen.getByText('toggle disabled'));
      await fireEvent.click(screen.getByText('pass'));
      await fireEvent.click(screen.getByText('validate'));
      await fireEvent.click(screen.getByText('toggle disabled'));

      expect(control.validationMessage).toBe('');
    });

    it('does not adopt a native message as the message it displaced', async () => {
      render(FieldRootValidationHost, { scenario: 'custom-validity-no-adopt-native' });

      const control = screen.getByTestId('control') as HTMLInputElement;

      await fireEvent.input(control, { target: { value: 'bad' } });
      expect(control.validationMessage).toBe('custom error');

      await fireEvent.input(control, { target: { value: 'a@b.co' } });
      expect(control.validity.customError).toBe(false);
      expect(control.validationMessage).toBe('');
    });

    it('keeps a message set outside the field on another input of the same field', async () => {
      const handleValidity = vi.fn((_state: FieldValidityState) => {});

      render(FieldRootValidationHost, {
        scenario: 'custom-validity-other-radio',
        onValidity: handleValidity,
      });

      const [cats, dogs] = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

      await fireEvent.click(screen.getByText('validate'));
      expect(cats.validationMessage).toBe('custom error');

      dogs.setCustomValidity('external error');
      await fireEvent.click(screen.getByTestId('dogs'));

      expect(cats.validationMessage).toBe('');
      expect(dogs.validationMessage).toBe('external error');
      expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
      expect(handleValidity.mock.lastCall?.[0].errors).toEqual(['external error']);
    });
  });

  describe('style hooks', () => {
    describe('touched', () => {
      it('should apply [data-touched] style hook to all components when touched', async () => {
        render(FieldRootHost, { scenario: 'style-touched' });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');
        const label = screen.getByTestId('label');
        const description = screen.getByTestId('description');

        expect(root).not.toHaveAttribute('data-touched');
        expect(control).not.toHaveAttribute('data-touched');
        expect(label).not.toHaveAttribute('data-touched');
        expect(description).not.toHaveAttribute('data-touched');
        expect(screen.queryByTestId('error')).toBe(null);

        await fireEvent.focus(control);
        await fireEvent.blur(control);

        expect(root).toHaveAttribute('data-touched', '');
        expect(control).toHaveAttribute('data-touched', '');
        expect(label).toHaveAttribute('data-touched', '');
        expect(description).toHaveAttribute('data-touched', '');
        expect(screen.queryByTestId('error')).toBe(null);
      });
    });

    describe('dirty', () => {
      it('should apply [data-dirty] style hook to all components when dirty', async () => {
        render(FieldRootHost, { scenario: 'style-dirty' });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');
        const label = screen.getByTestId('label');
        const description = screen.getByTestId('description');

        expect(root).not.toHaveAttribute('data-dirty');
        expect(control).not.toHaveAttribute('data-dirty');
        expect(label).not.toHaveAttribute('data-dirty');
        expect(description).not.toHaveAttribute('data-dirty');

        await fireEvent.input(control, { target: { value: 'value' } });

        expect(root).toHaveAttribute('data-dirty', '');
        expect(control).toHaveAttribute('data-dirty', '');
        expect(label).toHaveAttribute('data-dirty', '');
        expect(description).toHaveAttribute('data-dirty', '');

        await fireEvent.input(control, { target: { value: '' } });

        expect(root).not.toHaveAttribute('data-dirty');
        expect(control).not.toHaveAttribute('data-dirty');
        expect(label).not.toHaveAttribute('data-dirty');
        expect(description).not.toHaveAttribute('data-dirty');
      });

      it('should clear [data-dirty] when a null-valued control returns to its empty initial value', async () => {
        render(FieldRootHost, { scenario: 'style-dirty-numberfield' });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');

        expect(root).not.toHaveAttribute('data-dirty');

        await fireEvent.input(control, { target: { value: '5' } });
        await waitFor(() => {
          expect(root).toHaveAttribute('data-dirty', '');
        });

        await fireEvent.input(control, { target: { value: '' } });
        await waitFor(() => {
          expect(root).not.toHaveAttribute('data-dirty');
        });
      });

      it('should clear [data-dirty] when a Select returns to its null initial value', async () => {
        render(FieldRootHost, { scenario: 'style-dirty-select' });
        const root = screen.getByTestId('root');

        expect(root).not.toHaveAttribute('data-dirty');

        await fireEvent.click(screen.getByText('set'));
        await waitFor(
          () => {
            expect(root).toHaveAttribute('data-dirty', '');
          },
          { timeout: 100 },
        );

        await fireEvent.click(screen.getByText('clear'));
        await waitFor(
          () => {
            expect(root).not.toHaveAttribute('data-dirty');
          },
          { timeout: 100 },
        );
      });

      it('keeps [data-dirty] on a RadioGroup when returning to the first picked value', async () => {
        render(FieldRootHost, { scenario: 'style-dirty-radiogroup' });
        const root = screen.getByTestId('root');

        expect(root).not.toHaveAttribute('data-dirty');

        await fireEvent.click(screen.getByText('a'));
        await waitFor(() => {
          expect(root).toHaveAttribute('data-dirty', '');
        });

        await fireEvent.click(screen.getByText('b'));
        await fireEvent.click(screen.getByText('a'));

        await waitFor(() => {
          expect(root).toHaveAttribute('data-dirty', '');
        });
      });
    });

    describe('control remount', () => {
      it('clears dirty after an empty text control returns to empty following a null-valued control', async () => {
        render(FieldRootHost, { scenario: 'remount-null-to-text' });
        const root = screen.getByTestId('root');

        await fireEvent.click(screen.getByText('swap'));
        const control = screen.getByTestId('control');
        expect(root).not.toHaveAttribute('data-dirty');

        await fireEvent.input(control, { target: { value: 'x' } });
        expect(root).toHaveAttribute('data-dirty', '');

        await fireEvent.input(control, { target: { value: '' } });
        expect(root).not.toHaveAttribute('data-dirty');
      });

      it('keeps the original baseline when a controlled control remounts', async () => {
        render(FieldRootHost, { scenario: 'remount-controlled-baseline' });
        const root = screen.getByTestId('root');

        await fireEvent.input(screen.getByTestId('control'), { target: { value: 'b' } });
        await waitFor(() => {
          expect(root).toHaveAttribute('data-dirty', '');
        });

        await fireEvent.click(screen.getByText('toggle'));
        await fireEvent.click(screen.getByText('toggle'));

        expect(root).toHaveAttribute('data-dirty', '');

        await fireEvent.input(screen.getByTestId('control'), { target: { value: 'a' } });
        await waitFor(() => {
          expect(root).not.toHaveAttribute('data-dirty');
        });
      });

      it('keeps the field baseline when the control is swapped', async () => {
        render(FieldRootHost, { scenario: 'remount-swapped-baseline' });
        const root = screen.getByTestId('root');

        await fireEvent.click(screen.getByText('swap'));
        const control = screen.getByTestId('control');

        await fireEvent.input(control, { target: { value: 'y' } });
        await waitFor(() => {
          expect(root).toHaveAttribute('data-dirty', '');
        });

        await fireEvent.input(control, { target: { value: 'a' } });
        await waitFor(() => {
          expect(root).not.toHaveAttribute('data-dirty');
        });
      });
    });

    describe('filled', () => {
      it('should apply [data-filled] style hook to all components when filled', async () => {
        render(FieldRootHost, { scenario: 'style-filled' });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');
        const label = screen.getByTestId('label');
        const description = screen.getByTestId('description');

        expect(root).not.toHaveAttribute('data-filled');
        expect(control).not.toHaveAttribute('data-filled');
        expect(label).not.toHaveAttribute('data-filled');
        expect(description).not.toHaveAttribute('data-filled');

        await fireEvent.input(control, { target: { value: 'value' } });

        expect(root).toHaveAttribute('data-filled', '');
        expect(control).toHaveAttribute('data-filled', '');
        expect(label).toHaveAttribute('data-filled', '');
        expect(description).toHaveAttribute('data-filled', '');

        await fireEvent.input(control, { target: { value: '' } });

        expect(root).not.toHaveAttribute('data-filled');
        expect(control).not.toHaveAttribute('data-filled');
        expect(label).not.toHaveAttribute('data-filled');
        expect(description).not.toHaveAttribute('data-filled');
      });

      it('changes [data-filled] when the value is changed externally', async () => {
        const user = userEvent.setup();
        render(FieldRootHost, { scenario: 'style-filled-external' });

        expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled', '');

        await user.click(screen.getByRole('button', { name: 'change' }));
        expect(screen.getByRole('textbox')).toHaveAttribute('data-filled', '');

        await user.click(screen.getByRole('button', { name: 'reset' }));
        expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled', '');
      });
    });

    describe('focused', () => {
      it('should apply [data-focused] style hook to all components when focused', async () => {
        render(FieldRootHost, { scenario: 'style-focused' });

        const root = screen.getByTestId('root');
        const control = screen.getByTestId('control');
        const label = screen.getByTestId('label');
        const description = screen.getByTestId('description');

        expect(root).not.toHaveAttribute('data-focused');
        expect(control).not.toHaveAttribute('data-focused');
        expect(label).not.toHaveAttribute('data-focused');
        expect(description).not.toHaveAttribute('data-focused');

        await fireEvent.focus(control);

        expect(root).toHaveAttribute('data-focused', '');
        expect(control).toHaveAttribute('data-focused', '');
        expect(label).toHaveAttribute('data-focused', '');
        expect(description).toHaveAttribute('data-focused', '');

        await fireEvent.blur(control);

        expect(root).not.toHaveAttribute('data-focused');
        expect(control).not.toHaveAttribute('data-focused');
        expect(label).not.toHaveAttribute('data-focused');
        expect(description).not.toHaveAttribute('data-focused');
      });
    });
  });

  describe('defaultValue behavior', () => {
    it('should not reset to defaultValue when input value is programmatically changed and then focused', async () => {
      const inputRef: { current: HTMLInputElement | null | undefined } = { current: null };

      render(FieldRootHost, {
        scenario: 'default-value-ref',
        onInputRef: (el: HTMLInputElement | null | undefined) => {
          inputRef.current = el;
        },
      });

      const input = screen.getByTestId('input') as HTMLInputElement;
      expect(input.value).toBe('foo');

      if (inputRef.current) {
        inputRef.current.value = '';
      }
      expect(input.value).toBe('');

      await fireEvent.focus(input);
      expect(input.value).toBe('');
    });

    it('should not reset to defaultValue when input value is programmatically changed to non-empty value and then focused', async () => {
      const inputRef: { current: HTMLInputElement | null | undefined } = { current: null };

      render(FieldRootHost, {
        scenario: 'default-value-ref',
        onInputRef: (el: HTMLInputElement | null | undefined) => {
          inputRef.current = el;
        },
      });

      const input = screen.getByTestId('input') as HTMLInputElement;
      expect(input.value).toBe('foo');

      if (inputRef.current) {
        inputRef.current.value = 'abc';
      }
      expect(input.value).toBe('abc');

      await fireEvent.focus(input);
      expect(input.value).toBe('abc');
    });
  });

  describe('prop: dirty', () => {
    it('controls the dirty state', () => {
      render(FieldRootHost, { scenario: 'prop-dirty' });

      ['root', 'control', 'label', 'description'].forEach((part) => {
        expect(screen.getByTestId(part)).toHaveAttribute('data-dirty');
      });
    });

    it('uses the controlled dirty state for required validation', async () => {
      render(FieldRootHost, { scenario: 'prop-dirty-required' });

      const control = screen.getByTestId('control');
      await fireEvent.focus(control);
      await fireEvent.blur(control);

      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByTestId('error')).not.toBe(null);
    });

    it('does not update controlled dirty state from user input', async () => {
      render(FieldRootHost, { scenario: 'prop-dirty-false' });

      await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'changed' } });
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-dirty');
    });
  });

  describe('prop: touched', () => {
    it('controls the touched state', () => {
      render(FieldRootHost, { scenario: 'prop-touched' });

      ['root', 'control', 'label', 'description'].forEach((part) => {
        expect(screen.getByTestId(part)).toHaveAttribute('data-touched');
      });
    });

    it('does not update controlled touched state on blur', async () => {
      render(FieldRootHost, { scenario: 'prop-touched-false' });

      await fireEvent.focus(screen.getByRole('textbox'));
      await fireEvent.blur(screen.getByRole('textbox'));
      expect(screen.getByTestId('root')).not.toHaveAttribute('data-touched');
    });
  });

  describe('imperative validate (bind:this)', () => {
    it('validates the field when the `validate` method is called', async () => {
      const user = userEvent.setup();
      render(FieldRootHost, { scenario: 'actions-validate-required' });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByText('validate'));

      expect(screen.queryByTestId('error')).not.toBe(null);
    });

    it('validates a logical field without a mounted control', async () => {
      const user = userEvent.setup();
      render(FieldRootHost, { scenario: 'actions-validate-logical' });

      await user.click(screen.getByRole('button', { name: 'validate' }));

      expect(screen.getByText('Logical field error')).toBeVisible();
    });

    it('validates the current control value when the `validate` method is called', async () => {
      const user = userEvent.setup();
      const validate = vi.fn((value: unknown) => (value === 'valid' ? null : 'error'));

      render(FieldRootHost, { scenario: 'actions-validate-current', onValidateResult: validate });
      const control = screen.getByRole('textbox');

      await fireEvent.input(control, { target: { value: 'valid' } });
      await user.click(screen.getByText('validate'));

      expect(validate.mock.lastCall?.[0]).toBe('valid');
      expect(screen.queryByTestId('error')).toBe(null);
    });
  });
});
