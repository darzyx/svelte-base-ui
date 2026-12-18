import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { flushSync, hydrate, unmount } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Checkbox, type CheckboxRootChangeEventDetails } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import CheckboxRootUpstreamHost from './__fixtures__/CheckboxRootUpstreamHost.svelte';
import CheckboxRootGroupedParentHost from './__fixtures__/CheckboxRootGroupedParentHost.svelte';

let ssrServerPromise: Promise<ViteDevServer> | null = null;

function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-checkbox-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

describe('<Checkbox.Root />', () => {
  describeConformance(Checkbox.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    renderTag: 'span',
    isButtonLike: true,
  }));

  describe('ARIA attributes', () => {
    it('sets the correct aria attributes', async () => {
      const { rerender } = render(Checkbox.Root, { 'data-testid': 'test', required: false });

      expect(screen.getByRole('checkbox')).toBe(screen.getByTestId('test'));
      expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked');
      await rerender({ 'data-testid': 'test', required: true });
      expect(screen.getByRole('checkbox')).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('extra props', () => {
    it('can override the built-in attributes', () => {
      const { container } = render(Checkbox.Root, { role: 'switch' });
      expect(container.firstElementChild as HTMLElement).toHaveAttribute('role', 'switch');
    });
  });

  describe('id', () => {
    function getLabelControl(nativeButton: boolean) {
      return nativeButton
        ? screen.getByRole('checkbox')
        : document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    }

    it.each([false, true])(
      'drops an explicit id when the prop is removed (nativeButton=%s)',
      async (nativeButton) => {
        const { rerender } = render(CheckboxRootUpstreamHost, {
          scenario: 'id-test-case',
          checkboxId: 'explicit',
          nativeButton,
        });

        const label = screen.getByTestId('label');
        expect(getLabelControl(nativeButton)).toHaveAttribute('id', 'explicit');
        expect(label).toHaveAttribute('for', 'explicit');

        await rerender({
          scenario: 'id-test-case',
          checkboxId: undefined,
          nativeButton,
        });

        const control = getLabelControl(nativeButton);
        expect(control.id).not.toBe('');
        expect(control).not.toHaveAttribute('id', 'explicit');
        expect(label).toHaveAttribute('for', control.id);
      },
    );

    it.each([false, true])(
      'does not reuse an unmounted Checkbox id for a keyed id-less Checkbox (nativeButton=%s)',
      async (nativeButton) => {
        const { rerender } = render(CheckboxRootUpstreamHost, {
          scenario: 'id-test-case',
          checkboxKey: 'explicit',
          checkboxId: 'explicit',
          nativeButton,
        });

        const label = screen.getByTestId('label');
        expect(getLabelControl(nativeButton)).toHaveAttribute('id', 'explicit');
        expect(label).toHaveAttribute('for', 'explicit');

        await rerender({
          scenario: 'id-test-case',
          checkboxKey: 'generated',
          checkboxId: undefined,
          nativeButton,
        });

        const control = getLabelControl(nativeButton);
        expect(control.id).not.toBe('');
        expect(control).not.toHaveAttribute('id', 'explicit');
        expect(label).toHaveAttribute('for', control.id);
      },
    );

    it.each([false, true])(
      'defers an explicit id until hydration but keeps Field.Label associated during SSR (nativeButton=%s)',
      async (nativeButton) => {
        const filename = getSvelteComponentFilename(CheckboxRootUpstreamHost);
        expect(filename).not.toBeNull();

        const server = await getSsrServer();
        const [{ render: ssrRender }, ssrMod] = await Promise.all([
          server.ssrLoadModule('svelte/server'),
          server.ssrLoadModule(filename!),
        ]);

        const props = {
          scenario: 'id-test-case' as const,
          checkboxId: 'explicit',
          nativeButton,
        };
        const rendered = ssrRender(ssrMod.default, { props });
        const container = document.createElement('div');
        container.innerHTML = rendered.body;
        document.body.appendChild(container);

        let instance: Record<string, any> | null = null;
        try {
          const ssrControl = getLabelControl(nativeButton);
          expect(ssrControl.id).not.toBe('');
          expect(ssrControl).not.toHaveAttribute('id', 'explicit');
          expect(screen.getByTestId('label')).toHaveAttribute('for', ssrControl.id);

          instance = hydrate(CheckboxRootUpstreamHost, {
            target: container,
            props,
          });
          flushSync();

          await waitFor(() => {
            expect(getLabelControl(nativeButton)).toHaveAttribute('id', 'explicit');
          });
          expect(screen.getByTestId('label')).toHaveAttribute('for', 'explicit');
        } finally {
          if (instance) {
            void unmount(instance);
          }
          container.remove();
        }
      },
    );
  });

  describe('prop: onclick', () => {
    it.each([false, true])(
      'propagates a single click event to ancestors per user click (nativeButton=%s)',
      async (nativeButton) => {
        const handleParentClick = vi.fn();
        render(CheckboxRootUpstreamHost, {
          scenario: 'parent-click',
          nativeButton,
          onParentClick: handleParentClick,
        });

        await fireEvent.click(screen.getByTestId('checkbox'));

        expect(handleParentClick).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('checkbox')).toHaveAttribute('aria-checked', 'true');
      },
    );

    it.each([false, true])(
      'does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)',
      async (nativeButton) => {
        const handleParentClick = vi.fn();
        render(CheckboxRootUpstreamHost, {
          scenario: 'parent-click',
          nativeButton,
          onParentClick: handleParentClick,
          onclick: (event: MouseEvent) => event.stopPropagation(),
        });

        await fireEvent.click(screen.getByTestId('checkbox'));

        expect(handleParentClick).toHaveBeenCalledTimes(0);
        expect(screen.getByTestId('checkbox')).toHaveAttribute('aria-checked', 'true');
      },
    );
  });

  describe('interactions', () => {
    it('tolerates imperative interaction in its ref callback before the hidden input mounts', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'imperative-attach' });
      expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
    });

    it('should change its state when clicked', () => {
      render(Checkbox.Root);
      const [checkbox] = screen.getAllByRole('checkbox');
      const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
      expect(input!.checked).toBe(false);

      checkbox!.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'true');
      expect(input!.checked).toBe(true);

      checkbox!.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
      expect(input!.checked).toBe(false);
    });

    it('should update its state when changed from outside', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'controlled-toggle' });
      const [checkbox] = screen.getAllByRole('checkbox');
      const button = screen.getByText('Toggle');

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
      button.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'true');

      button.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });

    it('should call onCheckedChange when clicked', () => {
      const handleChange = vi.fn();
      render(Checkbox.Root, { onCheckedChange: handleChange });
      const [checkbox] = screen.getAllByRole('checkbox');

      checkbox!.click();
      flushSync();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0]![0]).toBe(true);
    });

    it('does not update its state when onCheckedChange cancels the event', async () => {
      const handleChange = vi.fn(
        (_checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => {
          eventDetails.cancel();
        },
      );

      render(Checkbox.Root, { onCheckedChange: handleChange });
      const checkbox = screen.getByRole('checkbox');
      const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });

      await fireEvent.click(checkbox);

      expect(handleChange.mock.calls.length).toBe(1);
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
      expect(input!.checked).toBe(false);
    });

    it('should report keyboard modifier event properties when calling onCheckedChange', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn(
        (_checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => eventDetails,
      );
      render(Checkbox.Root, { onCheckedChange: handleChange });
      const [checkbox] = screen.getAllByRole('checkbox');

      await user.keyboard('{Shift>}');
      await user.click(checkbox!);
      await user.keyboard('{/Shift}');

      expect(handleChange.mock.calls.length).toBe(1);
      expect((handleChange.mock.results[0]?.value.event as MouseEvent).shiftKey).toBe(true);
    });

    it('should update its state if the underlying input is toggled', () => {
      render(Checkbox.Root);
      const checkbox = screen.getByRole('checkbox');
      const internalInput = document.querySelector<HTMLInputElement>('input[type="checkbox"]');

      internalInput?.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    it('ignores a hidden input click canceled before Svelte handles it', async () => {
      const handleCheckedChange = vi.fn();
      render(Checkbox.Root, { onCheckedChange: handleCheckedChange });

      const checkbox = screen.getByRole('checkbox');
      const input = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true })[1]!;
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      event.preventDefault();

      await fireEvent(input, event);

      expect(handleCheckedChange).not.toHaveBeenCalled();
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });

    it('can be activated with Space key', async () => {
      const user = userEvent.setup();
      render(Checkbox.Root);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      await user.keyboard('[Tab]');
      expect(checkbox).toHaveFocus();

      await user.keyboard('[Space]');
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    it('does not activate with Enter key', async () => {
      const user = userEvent.setup();
      render(Checkbox.Root);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      await user.keyboard('[Tab]');
      expect(checkbox).toHaveFocus();

      await user.keyboard('[Enter]');
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('prop: disabled', () => {
    it('uses aria-disabled instead of HTML disabled', () => {
      render(Checkbox.Root, { disabled: true });
      expect(screen.getByRole('checkbox')).not.toHaveAttribute('disabled');
      expect(screen.getByRole('checkbox')).toHaveAttribute('aria-disabled', 'true');
    });

    it('should not change its state when clicked', () => {
      render(Checkbox.Root, { disabled: true });
      const [checkbox] = screen.getAllByRole('checkbox');

      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      checkbox!.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('prop: readOnly', () => {
    it('should have the `aria-readonly` attribute', () => {
      render(Checkbox.Root, { readOnly: true });
      expect(screen.getAllByRole('checkbox')[0]).toHaveAttribute('aria-readonly', 'true');
    });

    it('should not have the aria attribute when `readOnly` is not set', () => {
      render(Checkbox.Root);
      expect(screen.getAllByRole('checkbox')[0]).not.toHaveAttribute('aria-readonly');
    });

    it('should not change its state when clicked', () => {
      render(Checkbox.Root, { readOnly: true });
      const [checkbox] = screen.getAllByRole('checkbox');

      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      checkbox!.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });

    it('should not change its state when its label is clicked', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'readonly-wrapping-label' });
      const [checkbox] = screen.getAllByRole('checkbox');

      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      const labelElement = screen.getByTestId('label');

      labelElement.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('prop: indeterminate', () => {
    it('should set the `aria-checked` attribute as "mixed"', () => {
      render(Checkbox.Root, { indeterminate: true });
      expect(screen.getAllByRole('checkbox')[0]).toHaveAttribute('aria-checked', 'mixed');
    });

    it('should not change its state when clicked', () => {
      render(Checkbox.Root, { indeterminate: true });
      const [checkbox] = screen.getAllByRole('checkbox');

      expect(checkbox).toHaveAttribute('aria-checked', 'mixed');

      checkbox!.click();
      flushSync();

      expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
    });

    it('should not have the aria attribute when `indeterminate` is not set', () => {
      render(Checkbox.Root);
      expect(screen.getAllByRole('checkbox')[0]).not.toHaveAttribute('aria-checked', 'mixed');
    });

    it('should not be overridden by `checked` prop', () => {
      render(Checkbox.Root, { indeterminate: true, checked: true });
      expect(screen.getAllByRole('checkbox')[0]).toHaveAttribute('aria-checked', 'mixed');
    });

    it('sets the native input state when indeterminate', () => {
      render(Checkbox.Root, { indeterminate: true });

      const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });
      expect(input!.indeterminate).toBe(true);
    });

    it('keeps the native input state when checked changes while indeterminate remains', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'indeterminate-controlled-checked' });

      await fireEvent.click(screen.getByTestId('button'));

      const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });
      expect(input!.checked).toBe(true);
      expect(input!.indeterminate).toBe(true);
    });

    it('sets indeterminate style hooks on the root and indicator', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'indeterminate-style-hooks' });

      expect(screen.getByRole('checkbox')).toHaveAttribute('data-indeterminate', '');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-indeterminate', '');
    });

    it('sets grouped parent aria when manually indeterminate', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'indeterminate-grouped-parent' });

      expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'mixed');
    });

    it('sets grouped parent native input state when manually indeterminate', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'indeterminate-grouped-parent' });

      const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });
      expect(input!.indeterminate).toBe(true);
    });
  });

  it('should update its state if the underlying input is toggled (top-level)', () => {
    render(Checkbox.Root);
    const [checkbox] = screen.getAllByRole('checkbox');
    const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });

    input!.click();
    flushSync();

    expect(checkbox).toHaveAttribute('aria-checked', 'true');
  });

  it('should place the style hooks on the root and the indicator', async () => {
    const { rerender } = render(CheckboxRootUpstreamHost, {
      scenario: 'style-hooks',
      defaultChecked: true,
      disabled: true,
      readOnly: true,
      required: true,
    });

    const [checkbox] = screen.getAllByRole('checkbox');
    const indicator = checkbox!.querySelector('span');

    expect(checkbox).toHaveAttribute('data-checked', '');
    expect(checkbox).not.toHaveAttribute('data-unchecked');

    expect(checkbox).toHaveAttribute('data-disabled', '');
    expect(checkbox).toHaveAttribute('data-readonly', '');
    expect(checkbox).toHaveAttribute('data-required', '');

    expect(indicator).toHaveAttribute('data-checked', '');
    expect(indicator).not.toHaveAttribute('data-unchecked');

    expect(indicator).toHaveAttribute('data-disabled', '');
    expect(indicator).toHaveAttribute('data-readonly', '');
    expect(indicator).toHaveAttribute('data-required', '');

    await rerender({
      scenario: 'style-hooks',
      defaultChecked: true,
      disabled: false,
      readOnly: false,
      required: true,
    });
    await fireEvent.click(checkbox!);

    expect(checkbox).toHaveAttribute('data-unchecked', '');
    expect(checkbox).not.toHaveAttribute('data-checked');
  });

  it('should set the name attribute only on the input', () => {
    render(Checkbox.Root, { name: 'checkbox-name' });

    const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });
    expect(input).toHaveAttribute('name', 'checkbox-name');
    expect(screen.getByRole('checkbox')).not.toHaveAttribute('name');
  });

  describe('with native <label>', () => {
    it('should toggle the checkbox when a wrapping <label> is clicked', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'wrapping-label' });

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      await fireEvent.click(screen.getByTestId('label'));
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    it('should toggle the checkbox when a explicitly linked <label> is clicked', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'explicit-label' });

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      await fireEvent.click(screen.getByTestId('label'));
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    it('should associate `id` with the native button when `nativeButton=true`', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'native-button-label' });

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toHaveAttribute('id', 'myCheckbox');

      const hiddenInputs = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });
      const hiddenInput = hiddenInputs.find((input) => input !== checkbox);
      expect(hiddenInput).not.toBe(undefined);
      expect(hiddenInput).not.toHaveAttribute('id', 'myCheckbox');

      expect(checkbox).toHaveAttribute('aria-checked', 'false');
      await fireEvent.click(screen.getByTestId('label'));
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    it('falls back to the Field control id when id is empty', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'empty-id-field-fallback' });

      const label = screen.getByText('Label');
      const input = document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      const checkbox = screen.getByRole('checkbox');

      expect(input.id).not.toBe('');
      expect(label).toHaveAttribute('for', input.id);

      await fireEvent.click(label);
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    it('assigns an input id to a valueless child in a parent checkbox group', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'valueless-child-in-parent-group' });

      const input = document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      expect(input.id).not.toBe('');
    });

    it('assigns a root id to a valueless native button in a parent checkbox group', () => {
      render(CheckboxRootUpstreamHost, {
        scenario: 'valueless-native-button-in-parent-group',
      });

      expect(screen.getByRole('checkbox').id).not.toBe('');
    });
  });

  describe('Form', () => {
    it('triggers native HTML validation on submit', async () => {
      const user = userEvent.setup();
      render(CheckboxRootUpstreamHost, { scenario: 'form-native-validation' });

      const submit = screen.getByText('Submit');

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(submit);

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');
    });

    it('clears external errors on change', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'form-external-errors' });

      const checkbox = screen.getByTestId('checkbox');

      expect(checkbox).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('error')).toHaveTextContent('test');

      await fireEvent.click(checkbox);

      expect(checkbox).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('error')).toBe(null);
    });
  });

  describe('Field', () => {
    it('should receive disabled prop from Field.Root', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-disabled' });

      const [checkbox] = screen.getAllByRole('checkbox');
      expect(checkbox).toHaveAttribute('aria-disabled', 'true');
    });

    it('should receive name prop from Field.Root', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-name' });

      const [, input] = screen.getAllByRole<HTMLInputElement>('checkbox', { hidden: true });
      expect(input).toHaveAttribute('name', 'field-checkbox');
    });

    it('[data-touched]', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-basic' });

      const button = screen.getByTestId('button');

      await fireEvent.focus(button);
      await fireEvent.blur(button);

      expect(button).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-basic' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('data-dirty');

      await fireEvent.click(button);

      expect(button).toHaveAttribute('data-dirty', '');
    });

    describe('[data-filled]', () => {
      it('adds [data-filled] attribute when checked after being initially unchecked', async () => {
        render(CheckboxRootUpstreamHost, { scenario: 'field-basic' });

        const button = screen.getByTestId('button');

        expect(button).not.toHaveAttribute('data-filled');

        await fireEvent.click(button);

        expect(button).toHaveAttribute('data-filled', '');

        await fireEvent.click(button);

        expect(button).not.toHaveAttribute('data-filled');
      });

      it('removes [data-filled] attribute when unchecked after being initially checked', async () => {
        render(CheckboxRootUpstreamHost, { scenario: 'field-default-checked' });

        const button = screen.getByTestId('button');

        expect(button).toHaveAttribute('data-filled');

        await fireEvent.click(button);

        expect(button).not.toHaveAttribute('data-filled', '');
      });

      it('clears [data-filled] when a controlled checkbox remounts unchecked', async () => {
        render(CheckboxRootUpstreamHost, { scenario: 'field-remount-unchecked' });

        const root = screen.getByTestId('root');
        expect(root).toHaveAttribute('data-filled', '');

        await fireEvent.click(screen.getByText('clear'));

        expect(root).not.toHaveAttribute('data-filled');
      });

      it('adds [data-filled] attribute when any checkbox is filled when inside a group', async () => {
        render(CheckboxRootUpstreamHost, { scenario: 'field-group-filled' });

        const button1 = screen.getByTestId('button-1');
        const button2 = screen.getByTestId('button-2');

        expect(button1).toHaveAttribute('data-filled');
        expect(button2).toHaveAttribute('data-filled');

        await fireEvent.click(button1);

        expect(button1).toHaveAttribute('data-filled');
        expect(button2).toHaveAttribute('data-filled');

        await fireEvent.click(button2);

        expect(button1).not.toHaveAttribute('data-filled');
        expect(button2).not.toHaveAttribute('data-filled');
      });
    });

    it('[data-focused]', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-basic' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('data-focused');

      await fireEvent.focus(button);

      expect(button).toHaveAttribute('data-focused', '');

      await fireEvent.blur(button);

      expect(button).not.toHaveAttribute('data-focused');
    });

    it('does not set [data-focused] when disabled', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-disabled-checkbox' });

      const button = screen.getByTestId('button');

      await fireEvent.focus(button);

      expect(button).not.toHaveAttribute('data-focused');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused checkbox becomes disabled', async () => {
        const { rerender } = render(CheckboxRootUpstreamHost, {
          scenario: 'field-focused-without-blur',
          firstMounted: true,
          firstDisabled: false,
        });

        const button = screen.getByTestId('first');
        button.focus();
        flushSync();

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-without-blur',
          firstMounted: true,
          firstDisabled: true,
        });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
        expect(button).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused checkbox unmounts', async () => {
        const { rerender } = render(CheckboxRootUpstreamHost, {
          scenario: 'field-focused-without-blur',
          firstMounted: true,
          firstDisabled: false,
        });

        screen.getByTestId('first').focus();
        flushSync();

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-without-blur',
          firstMounted: false,
          firstDisabled: false,
        });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
      });

      it('is kept when the checkbox is focused during mount', () => {
        render(CheckboxRootUpstreamHost, { scenario: 'field-focus-on-mount' });
        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
      });
    });

    it('[data-invalid]', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-invalid' });

      const button = screen.getByTestId('button');

      expect(button).toHaveAttribute('data-invalid', '');
    });

    it('[data-valid]', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-valid' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('data-valid');
      expect(button).not.toHaveAttribute('data-invalid');

      await fireEvent.click(button);
      await fireEvent.focus(button);
      await fireEvent.blur(button);

      expect(button).toHaveAttribute('data-valid', '');
      expect(button).not.toHaveAttribute('data-invalid');
    });

    it('prop: validationMode=onSubmit', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-validation-on-submit' });

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(checkbox);
      expect(checkbox).toHaveAttribute('data-checked', '');
      await fireEvent.click(checkbox);
      expect(checkbox).toHaveAttribute('data-unchecked', '');
      expect(checkbox).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(screen.getByText('submit'));
      expect(checkbox).toHaveAttribute('aria-invalid', 'true');

      await fireEvent.click(checkbox);
      expect(checkbox).toHaveAttribute('data-checked', '');
      expect(checkbox).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(checkbox);
      expect(checkbox).toHaveAttribute('data-unchecked', '');
      expect(checkbox).toHaveAttribute('aria-invalid');

      await fireEvent.click(checkbox);
      expect(checkbox).toHaveAttribute('data-checked', '');
      expect(checkbox).not.toHaveAttribute('aria-invalid');
    });

    it('props: validationMode=onChange', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-validation-on-change' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(button);

      expect(button).toHaveAttribute('aria-invalid', 'true');
    });

    it('validates once when changed by the user', async () => {
      const user = userEvent.setup();
      const validate = vi.fn((_value: unknown) => null);

      render(CheckboxRootUpstreamHost, { scenario: 'field-validate-once', validate });

      await user.click(screen.getByRole('checkbox'));

      expect(validate).toHaveBeenCalledTimes(1);
      expect(validate.mock.lastCall?.[0]).toBe(true);
    });

    it('revalidates when a controlled value changes externally', async () => {
      const validateSpy = vi.fn((value: unknown) => ((value as boolean) ? 'error' : null));

      render(CheckboxRootUpstreamHost, {
        scenario: 'field-revalidate-external',
        validate: validateSpy,
      });

      const button = screen.getByTestId('button');
      const toggle = screen.getByText('Toggle externally');

      expect(button).not.toHaveAttribute('aria-invalid');
      const initialCallCount = validateSpy.mock.calls.length;

      await fireEvent.click(toggle);

      expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
      expect(validateSpy.mock.lastCall?.[0]).toBe(true);
      expect(button).toHaveAttribute('aria-invalid', 'true');
    });

    it('prop: validationMode=onBlur', async () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-validation-on-blur' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(button);
      await fireEvent.blur(button);

      expect(button).toHaveAttribute('aria-invalid', 'true');
    });

    describe('Field.Label', () => {
      describe('explicit association', () => {
        it('when label and checkbox are siblings', async () => {
          render(CheckboxRootUpstreamHost, { scenario: 'field-label-explicit' });

          const label = screen.getByText('Label');
          expect(label.getAttribute('id')).not.toBe(null);

          const input = document.querySelector('input[type="checkbox"]');
          expect(label.getAttribute('for')).toBe(input?.getAttribute('id'));

          const checkbox = screen.getByRole('checkbox');
          expect(checkbox.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));
          expect(checkbox).toHaveAttribute('aria-checked', 'false');

          await fireEvent.click(label);
          expect(checkbox).toHaveAttribute('aria-checked', 'true');
        });
      });

      describe('implicit association', () => {
        it('sets `for` on the label', async () => {
          render(CheckboxRootUpstreamHost, { scenario: 'field-label-implicit' });

          const label = screen.getByTestId('label');
          const input = document.querySelector('input[type="checkbox"]');
          expect(label.getAttribute('for')).not.toBe(null);
          expect(label.getAttribute('for')).toBe(input?.getAttribute('id'));

          const checkbox = screen.getByRole('checkbox');
          expect(label.getAttribute('id')).not.toBe(null);
          expect(checkbox.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));

          expect(checkbox).toHaveAttribute('aria-checked', 'false');
          await fireEvent.click(screen.getByText('OK'));
          expect(checkbox).toHaveAttribute('aria-checked', 'true');
        });
      });
    });

    it('Field.Description', () => {
      render(CheckboxRootUpstreamHost, { scenario: 'field-description' });

      const internalInput = screen.getByRole<HTMLInputElement>('checkbox');

      expect(internalInput).toHaveAttribute(
        'aria-describedby',
        `external-description ${screen.getByTestId('description').id}`,
      );
    });
  });

  it('should change state when clicking the checkbox if it has a wrapping label', async () => {
    render(CheckboxRootUpstreamHost, { scenario: 'wrapping-label' });

    const [checkbox] = screen.getAllByRole('checkbox');

    expect(checkbox).toHaveAttribute('aria-checked', 'false');

    await fireEvent.click(checkbox!);

    expect(checkbox).toHaveAttribute('aria-checked', 'true');

    await fireEvent.click(checkbox!);

    expect(checkbox).toHaveAttribute('aria-checked', 'false');
  });

  it('sets `aria-labelledby` from a sibling label associated with the hidden input', () => {
    render(CheckboxRootUpstreamHost, { scenario: 'sibling-label' });

    const label = screen.getByText('Label');
    expect(label.id).not.toBe('');
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-labelledby', label.id);
  });

  // Blocked by shared primitive bug: src/internals/labelable-provider/createAriaLabelledBy.svelte.ts:54
  // uses $effect.pre instead of $effect, so it reads labelSource.id before Svelte patches <input id>.
  it('updates fallback `aria-labelledby` when the hidden input id changes', async () => {
    render(CheckboxRootUpstreamHost, { scenario: 'dynamic-id-labels' });

    const checkbox = screen.getByRole('checkbox');
    const labelA = screen.getByText('Label A');

    expect(labelA.id).not.toBe('');
    expect(checkbox).toHaveAttribute('aria-labelledby', labelA.id);

    await fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

    const labelB = screen.getByText('Label B');

    await waitFor(
      () => {
        expect(checkbox).toHaveAttribute('aria-labelledby', labelB.id);
      },
      { timeout: 50 },
    );

    expect(labelB.id).not.toBe('');
    expect(labelB.id).not.toBe(labelA.id);
  });

  it('prefers `aria-label` over an associated label', () => {
    render(CheckboxRootUpstreamHost, { scenario: 'prefer-aria-label' });

    const [nativeLabelled, fieldLabelled] = screen.getAllByRole('checkbox');
    expect(nativeLabelled).not.toHaveAttribute('aria-labelledby');
    expect(nativeLabelled).toHaveAccessibleName('lease.pdf');
    expect(fieldLabelled).not.toHaveAttribute('aria-labelledby');
    expect(fieldLabelled).toHaveAccessibleName('notes.txt');
  });

  it.each(['', ' ', '\n\t '])('ignores a blank `aria-label` (%j)', (ariaLabel) => {
    render(CheckboxRootUpstreamHost, { scenario: 'blank-aria-label', ariaLabel });

    const [nativeLabelled, fieldLabelled, siblingLabelled] = screen.getAllByRole('checkbox');
    expect(nativeLabelled).toHaveAccessibleName('Native label');
    expect(fieldLabelled).toHaveAccessibleName('Field label');
    expect(siblingLabelled).toHaveAccessibleName('Sibling label');
  });

  describe.each(['native', 'Field.Label'] as const)('dynamic %s label', (labelType) => {
    it('updates the accessible name when `aria-label` is added, cleared, or removed', async () => {
      const { rerender } = render(CheckboxRootUpstreamHost, {
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: undefined,
      });
      const checkbox = screen.getByRole('checkbox');

      expect(checkbox).toHaveAccessibleName('Associated label');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: 'Custom name',
      });
      expect(checkbox).toHaveAccessibleName('Custom name');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: ' \n\t ',
      });
      expect(checkbox).toHaveAccessibleName('Associated label');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: 'Custom name',
      });
      expect(checkbox).toHaveAccessibleName('Custom name');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: undefined,
      });
      expect(checkbox).toHaveAccessibleName('Associated label');
    });

    it('updates the accessible name when the associated label mounts and unmounts', async () => {
      const { rerender } = render(CheckboxRootUpstreamHost, {
        scenario: 'dynamic-label',
        labelType,
        showLabel: false,
        ariaLabel: undefined,
      });
      const checkbox = screen.getByRole('checkbox');

      expect(checkbox).toHaveAccessibleName('');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: undefined,
      });
      expect(checkbox).toHaveAccessibleName('Associated label');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: false,
        ariaLabel: undefined,
      });
      expect(checkbox).toHaveAccessibleName('');
      expect(checkbox).not.toHaveAttribute('aria-labelledby');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: false,
        ariaLabel: 'Custom name',
      });
      expect(checkbox).toHaveAccessibleName('Custom name');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: 'Custom name',
      });
      expect(checkbox).toHaveAccessibleName('Custom name');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: false,
        ariaLabel: 'Custom name',
      });
      expect(checkbox).toHaveAccessibleName('Custom name');

      await rerender({
        scenario: 'dynamic-label',
        labelType,
        showLabel: true,
        ariaLabel: undefined,
      });
      expect(checkbox).toHaveAccessibleName('Associated label');
    });
  });

  it('can render a native button', async () => {
    const user = userEvent.setup();
    const { container } = render(CheckboxRootUpstreamHost, { scenario: 'native-button' });

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
    expect(container.querySelector('button')).toBe(checkbox);

    await user.keyboard('[Tab]');
    expect(checkbox).toHaveFocus();

    await user.keyboard('[Enter]');
    expect(checkbox).toHaveAttribute('aria-checked', 'false');

    await user.keyboard('[Space]');
    expect(checkbox).toHaveAttribute('aria-checked', 'true');

    await user.click(checkbox);
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
  });

  describe('grouped parent', () => {
    const allValues = ['a', 'b', 'c'];

    function getCheckedValues() {
      return allValues.filter(
        (value) => screen.getByTestId(value).getAttribute('aria-checked') === 'true',
      );
    }

    async function cycleToNone(user: ReturnType<typeof userEvent.setup>) {
      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'force' }));
      expect(parent).toHaveAttribute('aria-checked', 'mixed');

      return parent;
    }

    it('returns to the mixed value once no longer forced after a full cycle', async () => {
      const user = userEvent.setup();
      render(CheckboxRootGroupedParentHost);
      const parent = await cycleToNone(user);

      await user.click(screen.getByRole('button', { name: 'unforce' }));
      expect(parent).toHaveAttribute('aria-checked', 'false');

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a']);
    });

    it('checks every child while forced indeterminate after a full cycle', async () => {
      const user = userEvent.setup();
      render(CheckboxRootGroupedParentHost);
      const parent = await cycleToNone(user);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);
    });

    it('keeps the cycle when forced indeterminate while already mixed', async () => {
      const user = userEvent.setup();
      render(CheckboxRootGroupedParentHost, { disabledValue: 'a' });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('b'));
      await user.click(parent);
      expect(parent).toHaveAttribute('aria-checked', 'mixed');
      expect(getCheckedValues()).toEqual(['b', 'c']);

      await user.click(screen.getByRole('button', { name: 'force' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'unforce' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(['b']);
    });
  });
});
