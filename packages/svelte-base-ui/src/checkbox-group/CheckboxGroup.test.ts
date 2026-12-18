import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { flushSync, hydrate, unmount, type ComponentProps } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { CheckboxGroup, type CheckboxGroupChangeEventDetails } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { getSvelteComponentFilename } from '../test/hydrate.js';
import CheckboxGroupUpstreamHost from './__fixtures__/CheckboxGroupUpstreamHost.svelte';

let ssrServerPromise: Promise<ViteDevServer> | null = null;

function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-cbgroup-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

async function renderToStringInDom(props: ComponentProps<typeof CheckboxGroupUpstreamHost>) {
  const filename = getSvelteComponentFilename(CheckboxGroupUpstreamHost);
  const server = await getSsrServer();
  const [{ render: ssrRender }, ssrMod] = await Promise.all([
    server.ssrLoadModule('svelte/server'),
    server.ssrLoadModule(filename!),
  ]);

  const rendered = ssrRender(ssrMod.default, { props });
  const container = document.createElement('div');
  container.innerHTML = rendered.body;
  document.body.appendChild(container);

  let instance: Record<string, any> | null = null;
  return {
    container,
    hydrate() {
      instance = hydrate(CheckboxGroupUpstreamHost, { target: container, props });
      flushSync();
    },
    cleanup() {
      if (instance) {
        void unmount(instance);
      }
      container.remove();
    },
  };
}

describe('<CheckboxGroup />', () => {
  describeConformance(CheckboxGroup, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  describe('prop: id', () => {
    it('is forwarded to the root element', () => {
      render(CheckboxGroup, { id: 'group-id' });
      expect(screen.getByRole('group')).toHaveAttribute('id', 'group-id');
    });
  });

  describe('prop: value', () => {
    it('should control the value', async () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'controlled-value' });

      const red = screen.getByTestId('red');
      const green = screen.getByTestId('green');
      const blue = screen.getByTestId('blue');

      expect(red).toHaveAttribute('aria-checked', 'true');
      expect(green).toHaveAttribute('aria-checked', 'false');
      expect(blue).toHaveAttribute('aria-checked', 'false');

      await fireEvent.click(green);

      expect(red).toHaveAttribute('aria-checked', 'true');
      expect(green).toHaveAttribute('aria-checked', 'true');
      expect(blue).toHaveAttribute('aria-checked', 'false');

      await fireEvent.click(blue);

      expect(red).toHaveAttribute('aria-checked', 'true');
      expect(green).toHaveAttribute('aria-checked', 'true');
      expect(blue).toHaveAttribute('aria-checked', 'true');

      await fireEvent.click(green);

      expect(red).toHaveAttribute('aria-checked', 'true');
      expect(green).toHaveAttribute('aria-checked', 'false');
      expect(blue).toHaveAttribute('aria-checked', 'true');
    });

    it('supports an empty string item value', async () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'empty-string-item' });

      const empty = screen.getByTestId('empty');
      const other = screen.getByTestId('other');

      expect(empty).toHaveAttribute('aria-checked', 'true');
      expect(other).toHaveAttribute('aria-checked', 'false');

      await fireEvent.click(empty);

      expect(empty).toHaveAttribute('aria-checked', 'false');
    });

    it('treats a controlled value that becomes undefined as an empty array', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        render(CheckboxGroupUpstreamHost, { scenario: 'controlled-becomes-undefined' });

        expect(screen.getByTestId('red')).toHaveAttribute('aria-checked', 'true');

        await fireEvent.click(screen.getByText('Clear'));

        expect(screen.getByTestId('red')).toHaveAttribute('aria-checked', 'false');
      } finally {
        consoleError.mockRestore();
        consoleWarn.mockRestore();
      }
    });
  });

  describe('prop: onValueChange', () => {
    it('should be called when the value changes', async () => {
      const handleValueChange = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'on-value-change',
        onValueChange: handleValueChange,
      });

      const red = screen.getByTestId('red');
      const green = screen.getByTestId('green');
      const blue = screen.getByTestId('blue');

      await fireEvent.click(red);
      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['red']);

      await fireEvent.click(green);
      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[1]![0]).toEqual(['red', 'green']);

      await fireEvent.click(blue);
      expect(handleValueChange.mock.calls.length).toBe(3);
      expect(handleValueChange.mock.calls[2]![0]).toEqual(['red', 'green', 'blue']);
    });

    it('should treat an omitted defaultValue as an empty array', async () => {
      const handleValueChange = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'omitted-default-value',
        onValueChange: handleValueChange,
      });

      const red = screen.getByTestId('red');
      const green = screen.getByTestId('green');

      await fireEvent.click(red);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['red']);

      await fireEvent.click(green);
      expect(handleValueChange.mock.calls[1]![0]).toEqual(['red', 'green']);

      await fireEvent.click(red);
      expect(handleValueChange.mock.calls[2]![0]).toEqual(['green']);
    });

    it('does not update the group when onValueChange cancels the event', async () => {
      const handleValueChange = vi.fn(
        (_value: string[], eventDetails: CheckboxGroupChangeEventDetails) => {
          eventDetails.cancel();
        },
      );

      render(CheckboxGroupUpstreamHost, {
        scenario: 'cancel-on-value-change',
        onValueChange: handleValueChange,
      });

      const red = screen.getByTestId('red');
      const green = screen.getByTestId('green');

      await fireEvent.click(red);

      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['red']);
      expect(red).toHaveAttribute('aria-checked', 'false');
      expect(green).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('prop: defaultValue', () => {
    it('treats null as an empty array', () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'null-default-value' });
      expect(screen.getByRole('group')).toBeInTheDocument();
    });

    it('should set the initial value', async () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'default-value-initial' });

      const red = screen.getByTestId('red');
      const green = screen.getByTestId('green');
      const blue = screen.getByTestId('blue');

      expect(red).toHaveAttribute('aria-checked', 'true');
      expect(green).toHaveAttribute('aria-checked', 'false');
      expect(blue).toHaveAttribute('aria-checked', 'false');

      await fireEvent.click(green);

      expect(red).toHaveAttribute('aria-checked', 'true');
      expect(green).toHaveAttribute('aria-checked', 'true');
      expect(blue).toHaveAttribute('aria-checked', 'false');
    });

    it('keeps omitted defaults isolated between groups', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'isolated-defaults' });

      const aParent = screen.getByTestId('a-parent');
      const a1 = screen.getByTestId('a-1');
      const a2 = screen.getByTestId('a-2');
      const bParent = screen.getByTestId('b-parent');
      const b1 = screen.getByTestId('b-1');
      const b2 = screen.getByTestId('b-2');

      await user.click(a1);
      expect(aParent).toHaveAttribute('aria-checked', 'mixed');
      expect(bParent).toHaveAttribute('aria-checked', 'false');
      expect(b1).toHaveAttribute('aria-checked', 'false');
      expect(b2).toHaveAttribute('aria-checked', 'false');

      await user.click(bParent);
      expect(b1).toHaveAttribute('aria-checked', 'true');
      expect(b2).toHaveAttribute('aria-checked', 'true');
      expect(a1).toHaveAttribute('aria-checked', 'true');
      expect(a2).toHaveAttribute('aria-checked', 'false');

      await user.click(aParent);
      expect(a1).toHaveAttribute('aria-checked', 'true');
      expect(a2).toHaveAttribute('aria-checked', 'true');
      expect(bParent).toHaveAttribute('aria-checked', 'true');

      await user.click(b1);
      expect(bParent).toHaveAttribute('aria-checked', 'mixed');
      expect(aParent).toHaveAttribute('aria-checked', 'true');
    });
  });

  describe('prop: disabled', () => {
    it('disables all checkboxes when `true`', () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'disabled-true' });

      expect(screen.getByTestId('red')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('green')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('blue')).toHaveAttribute('aria-disabled', 'true');
    });

    it('does not disable all checkboxes when `false`', () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'disabled-false' });

      expect(screen.getByTestId('red')).not.toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('green')).not.toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('blue')).not.toHaveAttribute('aria-disabled', 'true');
    });

    it('takes precedence over individual checkboxes', () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'disabled-precedence' });

      expect(screen.getByTestId('red')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('green')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('blue')).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('Field', () => {
    it('[data-dirty]', async () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'field-dirty' });

      const group = screen.getByRole('group');
      const banana = screen.getByTestId('banana');

      expect(group).not.toHaveAttribute('data-dirty');

      await fireEvent.click(banana);
      expect(group).toHaveAttribute('data-dirty', '');

      await fireEvent.click(banana);
      expect(group).not.toHaveAttribute('data-dirty');
    });

    it('[data-dirty] is removed when the parent checkbox returns to the initial value', async () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'field-dirty-parent-return' });

      const group = screen.getByRole('group');
      const parent = screen.getByTestId('parent');

      await fireEvent.click(parent);
      await fireEvent.click(parent);

      expect(group).toHaveAttribute('data-dirty', '');

      await fireEvent.click(parent);

      expect(group).not.toHaveAttribute('data-dirty');
    });

    it('[data-filled] follows the group value even without a matching rendered checkbox', async () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'field-filled-unrendered' });

      const group = screen.getByRole('group');
      const apple = screen.getByTestId('apple');

      expect(group).toHaveAttribute('data-filled', '');

      await fireEvent.click(apple);
      await fireEvent.click(apple);

      expect(group).toHaveAttribute('data-filled', '');
    });

    it('keeps a required error while another required checkbox in the group is unchecked', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'field-multiple-required' });

      const checkboxes = screen.getAllByTestId('checkbox');

      await user.click(screen.getByText('submit'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(checkboxes[1]!);
      await user.click(screen.getByText('submit'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(checkboxes[0]!);
      await user.click(screen.getByText('submit'));
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('ignores a disabled required checkbox when validating the group', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'field-disabled-required' });

      await user.click(screen.getByText('submit'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(screen.getByTestId('cb-enabled'));
      await user.click(screen.getByText('submit'));
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('keeps validating the remaining required checkbox after a checked sibling unmounts', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'field-unmount-checked-required' });

      await user.click(screen.getByText('submit'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(screen.getByTestId('checkbox-https'));
      await user.click(screen.getByText('remove'));
      await user.click(screen.getByText('submit'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(screen.getByTestId('checkbox-http'));
      await user.click(screen.getByText('submit'));
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('validationMode=onChange keeps the error until every required checkbox is ticked', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'field-onchange-required' });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByTestId('cb-https'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(screen.getByTestId('cb-http'));
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('validationMode=onBlur keeps the error until every required checkbox is ticked', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'field-onblur-required' });

      await user.click(screen.getByTestId('cb-https'));
      expect(screen.queryByTestId('error')).toBe(null);

      await fireEvent.blur(screen.getByTestId('cb-https'));
      expect(screen.getByTestId('error')).toHaveTextContent('required');

      await user.click(screen.getByTestId('cb-http'));
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('does not leave a stale custom error when toggling checkboxes in a group', async () => {
      const validateSpy = vi.fn((value: unknown) =>
        (value as string[]).length < 2 ? 'pick two' : null,
      );
      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-no-stale-custom-error',
        validate: validateSpy,
      });

      const http = screen.getByTestId('cb-http');
      const https = screen.getByTestId('cb-https');

      await fireEvent.click(http);
      expect(http).toHaveAttribute('aria-invalid', 'true');

      await fireEvent.click(https);
      expect(http).not.toHaveAttribute('aria-invalid');
      expect(https).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(http);
      expect(https).toHaveAttribute('aria-invalid', 'true');
    });

    it('clears custom validity from disabled registered inputs when the group becomes valid', async () => {
      const user = userEvent.setup();
      render(CheckboxGroupUpstreamHost, { scenario: 'field-clear-disabled-custom-validity' });

      await user.click(screen.getByTestId('cb-http'));

      const httpInput = document.querySelector<HTMLInputElement>(
        'input[type="checkbox"][value="http"]',
      );
      expect(httpInput?.validity.customError).toBe(true);

      await user.click(screen.getByText('disable'));
      await user.click(screen.getByTestId('cb-https'));

      expect(httpInput?.validity.customError).toBe(false);
    });

    it('prop: validationMode=onSubmit', async () => {
      const user = userEvent.setup();
      const validateSpy = vi.fn((value: unknown) => {
        const v = value as string[];
        if (v.length === 0) {
          return 'custom error 1';
        }
        if (v.length < 2) {
          return 'custom error 2';
        }
        if (v.includes('two')) {
          return 'custom error 3';
        }
        return null;
      });
      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-validation-on-submit',
        validate: validateSpy,
      });

      const checkboxes = screen.getAllByTestId('checkbox');
      const [checkbox1, checkbox2, checkbox3] = checkboxes;
      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

      await user.click(checkbox2!);
      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

      await user.click(screen.getByText('submit'));
      checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid'));

      await user.click(checkbox1!);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['two', 'one']);
      checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid'));
      await user.click(checkbox2!);
      await user.click(checkbox3!);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['one', 'three']);
      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
    });

    it('prop: validationMode=onChange', async () => {
      const validateSpy = vi.fn((value: unknown) => {
        const v = value as string[];
        return v.includes('one') ? 'error' : null;
      });
      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-validation-on-change',
        validate: validateSpy,
      });

      const checkboxes = screen.getAllByTestId('checkbox');
      const [checkbox1, checkbox2, checkbox3] = checkboxes;

      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

      await fireEvent.click(checkbox1!);
      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
      expect(validateSpy.mock.calls.length).toBe(1);
      expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

      await fireEvent.click(checkbox2!);
      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
      expect(validateSpy.mock.calls.length).toBe(2);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['two']);

      await fireEvent.click(checkbox1!);
      checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
      expect(validateSpy.mock.calls.length).toBe(3);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['two', 'one']);

      await fireEvent.click(checkbox3!);
      checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
    });

    it('validates with the group value when toggling the parent checkbox', async () => {
      const user = userEvent.setup();
      const validateSpy = vi.fn((_value: unknown) => null);

      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-validate-parent-toggle',
        validate: validateSpy,
      });

      const parent = screen.getByTestId('parent');

      await user.click(parent);
      expect(validateSpy).toHaveBeenCalledTimes(1);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['apple', 'orange']);

      await user.click(parent);
      expect(validateSpy).toHaveBeenCalledTimes(2);
      expect(validateSpy.mock.lastCall?.[0]).toEqual([]);
    });

    it('revalidates when the controlled value changes externally', async () => {
      const validateSpy = vi.fn((value: unknown) => {
        const values = value as string[];
        return values.includes('one') ? 'error' : null;
      });

      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-revalidate-external',
        validate: validateSpy,
      });

      const checkboxes = screen.getAllByTestId('checkbox');
      const toggle = screen.getByText('Select externally');

      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
      const initialCallCount = validateSpy.mock.calls.length;

      await fireEvent.click(toggle);

      expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['one']);
      checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
    });

    it('prop: validationMode=onBlur', async () => {
      const validateSpy = vi.fn((value: unknown) => {
        const v = value as string[];
        return v.includes('one') ? 'error' : null;
      });
      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-validation-on-blur',
        validate: validateSpy,
      });

      const checkboxes = screen.getAllByTestId('checkbox');
      const [checkbox1, , checkbox3] = checkboxes;

      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

      await fireEvent.click(checkbox1!);
      expect(validateSpy.mock.calls.length).toBe(0);
      await fireEvent.blur(checkbox1!);
      expect(validateSpy.mock.calls.length).toBe(1);
      expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

      await fireEvent.click(checkbox3!);
      expect(validateSpy.mock.calls.length).toBe(1);
      await fireEvent.blur(checkbox3!);
      expect(validateSpy.mock.calls.length).toBe(2);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['three']);

      checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

      await fireEvent.click(checkbox1!);
      expect(validateSpy.mock.calls.length).toBe(2);
      await fireEvent.blur(checkbox1!);
      expect(validateSpy.mock.calls.length).toBe(3);
      expect(validateSpy.mock.lastCall?.[0]).toEqual(['three', 'one']);

      checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
    });
  });

  describe('Field.Label', () => {
    function expectUniqueIds(expectedCount: number) {
      const ids = Array.from(document.querySelectorAll('[id]'), (element) => element.id);
      expect(ids).toHaveLength(expectedCount);
      expect(new Set(ids).size).toBe(ids.length);
    }

    it.each([false, true])(
      'keeps checkbox ids unique when the group shares one Field.Root (nativeButton=%s)',
      (nativeButton) => {
        render(CheckboxGroupUpstreamHost, { scenario: 'shared-field-root-group', nativeButton });

        expectUniqueIds(nativeButton ? 4 : 7);
        expect(screen.getByTestId('parent').getAttribute('aria-controls')!.split(' ')).toEqual([
          screen.getByTestId('fuji').id,
          screen.getByTestId('gala').id,
        ]);
      },
    );

    it.each([false, true])(
      'keeps checkbox ids unique in a shared Field.Root during SSR (nativeButton=%s)',
      async (nativeButton) => {
        const ssr = await renderToStringInDom({
          scenario: 'shared-field-root-group',
          nativeButton,
        });
        try {
          expectUniqueIds(nativeButton ? 4 : 7);
        } finally {
          ssr.cleanup();
        }
      },
    );

    it.each([false, true])(
      'keeps ids unique without allValues in a shared Field.Root (nativeButton=%s)',
      (nativeButton) => {
        render(CheckboxGroupUpstreamHost, {
          scenario: 'shared-field-root-no-all-values',
          nativeButton,
        });

        expectUniqueIds(nativeButton ? 3 : 5);
      },
    );

    it('labels the group rather than pointing Field.Label at one checkbox inside it', async () => {
      const ssr = await renderToStringInDom({
        scenario: 'shared-field-root-group',
        nativeButton: false,
      });
      try {
        expect(screen.getByText('Apples')).toHaveAttribute('for');

        ssr.hydrate();

        const label = screen.getByText('Apples');
        await waitFor(() => {
          expect(label).not.toHaveAttribute('for');
        });
        expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', label.id);
      } finally {
        ssr.cleanup();
      }
    });

    it('gives each checkbox in a shared Field.Root its own accessible name', () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'shared-field-root-accessible-names' });

      ['All', 'Fuji', 'Gala'].forEach((name, index) => {
        const testId = ['parent', 'fuji', 'gala'][index]!;
        const labelId = screen.getByTestId(testId).getAttribute('aria-labelledby')!;
        expect(document.getElementById(labelId)).toHaveTextContent(name);
      });
    });

    it.each([
      { nativeButton: false, parent: false },
      { nativeButton: true, parent: false },
      { nativeButton: false, parent: true },
      { nativeButton: true, parent: true },
    ])(
      'associates Field.Label with a grouped Checkbox during SSR (nativeButton=$nativeButton, parent=$parent)',
      async ({ nativeButton, parent }) => {
        const ssr = await renderToStringInDom({
          scenario: 'ssr-grouped-label-assoc',
          nativeButton,
          parent,
        });
        try {
          const control = nativeButton
            ? screen.getByRole('checkbox')
            : document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
          expect(control.id).not.toBe('');
          expect(screen.getByTestId('label')).toHaveAttribute('for', control.id);
        } finally {
          ssr.cleanup();
        }
      },
    );

    it.each([false, true])(
      'points parent aria-controls at the children once they register (nativeButton=%s)',
      async (nativeButton) => {
        const ssr = await renderToStringInDom({
          scenario: 'ssr-parent-aria-controls',
          nativeButton,
        });
        try {
          expect(screen.getByTestId('parent')).not.toHaveAttribute('aria-controls');

          [screen.getByTestId('parent'), screen.getByTestId('fuji')].forEach((control, index) => {
            const labelable = nativeButton ? control : control.nextElementSibling;
            expect(labelable).not.toBe(null);
            expect(screen.getAllByTestId('label')[index]).toHaveAttribute('for', labelable!.id);
          });

          ssr.hydrate();

          await waitFor(() => {
            expect(screen.getByTestId('parent')).toHaveAttribute(
              'aria-controls',
              screen.getByTestId('fuji').id,
            );
          });
        } finally {
          ssr.cleanup();
        }
      },
    );

    it('implicit association', async () => {
      const changeSpy = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-label-implicit',
        onCheckedChange: changeSpy,
      });

      const checkboxes = screen.getAllByRole('checkbox');
      const labels = screen.getAllByTestId('label');
      const inputs = document.querySelectorAll('input[type="checkbox"]');

      checkboxes.forEach((checkbox, index) => {
        const label = labels[index]!;
        const input = inputs[index]!;

        expect(label.getAttribute('for')).not.toBe(null);
        expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
        expect(label.getAttribute('id')).not.toBe(null);
        expect(label.getAttribute('id')).toBe(checkbox.getAttribute('aria-labelledby'));
      });

      await fireEvent.click(labels[2]!);
      expect(changeSpy.mock.calls.length).toBe(1);
    });

    it('explicit association', async () => {
      const changeSpy = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'field-label-explicit',
        onCheckedChange: changeSpy,
      });

      const checkboxes = screen.getAllByRole('checkbox');
      const labels = screen.getAllByTestId('label');
      const descriptions = screen.getAllByTestId('description');
      const inputs = document.querySelectorAll('input[type="checkbox"]');

      checkboxes.forEach((checkbox, index) => {
        const label = labels[index]!;
        const description = descriptions[index]!;
        const input = inputs[index]!;

        expect(label.getAttribute('for')).not.toBe(null);
        expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
        expect(label.getAttribute('id')).not.toBe(null);
        expect(label.getAttribute('id')).toBe(checkbox.getAttribute('aria-labelledby'));
        expect(description.getAttribute('id')).not.toBe(null);
        expect(description.getAttribute('id')).toBe(checkbox.getAttribute('aria-describedby'));
      });

      await fireEvent.click(screen.getByText('Gala'));
      expect(changeSpy.mock.calls.length).toBe(1);
    });
  });

  describe('Field.Description', () => {
    it('links the group and individual checkboxes', () => {
      render(CheckboxGroupUpstreamHost, { scenario: 'field-description' });

      const groupDescription = screen.getByTestId('group-description');
      const groupDescriptionId = groupDescription.getAttribute('id');
      expect(groupDescriptionId).not.toBe(null);
      expect(screen.getByRole('group').getAttribute('aria-describedby')).toContain(
        groupDescriptionId,
      );
      expect(screen.getByRole('checkbox').getAttribute('aria-describedby')).toContain(
        groupDescriptionId,
      );
      expect(screen.getByRole('checkbox')).toHaveAttribute(
        'aria-describedby',
        `checkbox-description ${groupDescriptionId}`,
      );
      expect(screen.getByRole('group')).toHaveAttribute(
        'aria-describedby',
        `external-description ${groupDescriptionId}`,
      );
    });
  });

  describe('Form values', () => {
    it('projects selected enabled checkboxes while preserving the logical validation value', async () => {
      const handleSubmit = vi.fn();
      const validateGroup = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);
      const validateOther = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);

      render(CheckboxGroupUpstreamHost, {
        scenario: 'form-values-disabled-projection',
        onFormSubmit: handleSubmit,
        validate: validateGroup,
        validateOther,
      });

      await fireEvent.click(screen.getByText('Submit'));

      expect(validateGroup).toHaveBeenLastCalledWith(['apple', 'banana'], {
        fruits: ['apple'],
        other: 'value',
      });
      expect(validateOther.mock.lastCall?.[1].fruits).toEqual(['apple']);
      expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(['apple']);

      await fireEvent.click(screen.getByText('Enable'));
      await fireEvent.click(screen.getByText('Submit'));

      expect(validateGroup).toHaveBeenLastCalledWith(['apple', 'banana'], {
        fruits: ['apple', 'banana'],
        other: 'value',
      });
      expect(validateOther.mock.lastCall?.[1].fruits).toEqual(['apple', 'banana']);
      expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(['apple', 'banana']);
    });

    it('omits selected unmounted checkboxes while retaining group state across remounts', async () => {
      const handleSubmit = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'form-values-unmounted-remount',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('Toggle'));
      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });

      await fireEvent.click(screen.getByText('Toggle'));
      expect(screen.getByTestId('banana')).toHaveAttribute('aria-checked', 'true');

      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple', 'banana'] });
    });

    it('preserves the logical field-name value when Checkbox.Root has no value prop', async () => {
      const handleSubmit = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'form-values-no-value-prop',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['fruits'] });
    });

    it('updates duplicate-value registrations before a parent layout effect submits', async () => {
      const handleSubmit = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'form-values-duplicate-trim',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('Trim'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ items: ['two'] });
    });

    it('omits selected checkboxes associated with another form', async () => {
      const handleSubmit = vi.fn();
      render(CheckboxGroupUpstreamHost, {
        scenario: 'form-values-external-form',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
    });

    it('includes a context-portaled checkbox without native form association', async () => {
      const handleSubmit = vi.fn();
      const portalContainer = document.createElement('div');
      document.body.append(portalContainer);

      try {
        render(CheckboxGroupUpstreamHost, {
          scenario: 'form-values-portaled-checkbox',
          portalTarget: portalContainer,
          onFormSubmit: handleSubmit,
        });

        await fireEvent.click(screen.getByText('Submit'));
        expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
      } finally {
        portalContainer.remove();
      }
    });

    it('includes a group fully portaled outside the form element', async () => {
      const handleSubmit = vi.fn();
      const portalContainer = document.createElement('div');
      document.body.append(portalContainer);

      try {
        render(CheckboxGroupUpstreamHost, {
          scenario: 'form-values-portaled-group',
          portalTarget: portalContainer,
          onFormSubmit: handleSubmit,
        });

        await fireEvent.click(screen.getByText('Submit'));
        expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
      } finally {
        portalContainer.remove();
      }
    });

    it('includes a portaled checkbox explicitly associated with the Form', async () => {
      const handleSubmit = vi.fn();
      const portalContainer = document.createElement('div');
      document.body.append(portalContainer);

      try {
        render(CheckboxGroupUpstreamHost, {
          scenario: 'form-values-portaled-with-form',
          portalTarget: portalContainer,
          onFormSubmit: handleSubmit,
        });

        await fireEvent.click(screen.getByText('Submit'));
        expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
      } finally {
        portalContainer.remove();
      }
    });

    it('omits checkboxes disabled by a fieldset', async () => {
      const handleSubmit = vi.fn();
      const validate = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);

      render(CheckboxGroupUpstreamHost, {
        scenario: 'form-values-fieldset-disabled',
        onFormSubmit: handleSubmit,
        validate,
      });

      await fireEvent.click(screen.getByText('Submit'));

      expect(validate.mock.lastCall?.[1].fruits).toEqual(['apple']);
      expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(['apple']);
    });
  });
});
