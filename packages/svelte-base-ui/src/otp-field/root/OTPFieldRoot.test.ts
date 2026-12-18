import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { OTPField, type OTPFieldRootChangeEventDetails } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import OTPFieldRootUpstreamHost from './__fixtures__/OTPFieldRootUpstreamHost.svelte';

let ssrServerPromise: Promise<ViteDevServer> | null = null;

function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-otp-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

async function renderToStringInDom(props: Record<string, any>) {
  const filename = getSvelteComponentFilename(OTPFieldRootUpstreamHost);
  const server = await getSsrServer();
  const [{ render: ssrRender }, ssrMod] = await Promise.all([
    server.ssrLoadModule('svelte/server'),
    server.ssrLoadModule(filename!),
  ]);
  const rendered = ssrRender(ssrMod.default, { props });
  const container = document.createElement('div');
  container.innerHTML = rendered.body;
  document.body.appendChild(container);
  return {
    container,
    cleanup() {
      container.remove();
    },
  };
}

function pasteText(target: HTMLElement, text: string): boolean {
  const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvent, 'clipboardData', {
    value: {
      getData(type: string) {
        return type === 'text/plain' || type === 'text' ? text : '';
      },
    },
  });
  const result = target.dispatchEvent(pasteEvent);
  flushSync();
  return result;
}

function getValues(): string {
  return screen
    .getAllByRole<HTMLInputElement>('textbox')
    .map((input) => input.value)
    .join('');
}

describe('<OTPField.Root />', () => {
  describeConformance(OTPField.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    componentProps: { length: 1 },
  }));

  describe('value handling', () => {
    it('splits the default value across inputs', () => {
      render(OTPFieldRootUpstreamHost, { defaultValue: '12a34b56' });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    });

    it('clamps an overlong default value to the rendered slot count', () => {
      render(OTPFieldRootUpstreamHost, { defaultValue: '12a34b56c7', name: 'otp' });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

      expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
      expect(inputs[0]).toHaveAttribute('maxlength', '6');
      inputs.slice(1).forEach((input) => {
        expect(input).not.toHaveAttribute('maxlength');
      });
      expect(hiddenInput).toHaveValue('123456');
    });

    it('assigns slot indexes from render order when omitted', () => {
      render(OTPFieldRootUpstreamHost, { scenario: 'three-slots' });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3']);
    });

    it('supports grouped layouts without affecting slot counting', () => {
      render(OTPFieldRootUpstreamHost, { scenario: 'grouped-layout' });

      const root = screen.getByRole('group');
      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

      expect(root).toContainElement(screen.getByTestId('first-group'));
      expect(root).toContainElement(screen.getByTestId('second-group'));
      expect(screen.getByText('-')).toBeVisible();
      expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    });

    it('updates the rendered value in controlled mode', async () => {
      const { rerender } = render(OTPFieldRootUpstreamHost, { value: '123456' });
      expect(getValues()).toBe('123456');

      await rerender({ value: '654321' });
      expect(getValues()).toBe('654321');
    });

    describe('prop: validationType', () => {
      describe('built-in filtering', () => {
        it('supports alphabetic values when set to `alpha`', () => {
          render(OTPFieldRootUpstreamHost, { defaultValue: '1a2b3Cd4', validationType: 'alpha' });

          const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
          expect(inputs.map((input) => input.value)).toEqual(['a', 'b', 'C', 'd', '', '']);
        });

        it('supports typing alphabetic values when set to `alpha`', async () => {
          render(OTPFieldRootUpstreamHost, { validationType: 'alpha' });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(firstInput!, { target: { value: '1a2b3C' } });

          expect(getValues()).toBe('abC');
        });

        it('supports alphanumeric values when set to `alphanumeric`', async () => {
          render(OTPFieldRootUpstreamHost, { validationType: 'alphanumeric' });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(firstInput!, { target: { value: 'A1-B2c3' } });

          expect(getValues()).toBe('A1B2c3');
        });

        it('applies single-character validation to each visible slot', () => {
          render(OTPFieldRootUpstreamHost, { validationType: 'alphanumeric' });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          expect(firstInput).toHaveAttribute('pattern', '[a-zA-Z0-9]{1}');
        });
      });

      describe('hidden validation input', () => {
        it('renders the hidden validation input with an alphanumeric pattern during SSR', async () => {
          const ssr = await renderToStringInDom({
            name: 'otp',
            required: true,
            validationType: 'alphanumeric',
          });
          try {
            const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
            expect(hiddenInput).not.toBeNull();
            expect(hiddenInput).toHaveAttribute('pattern', '[a-zA-Z0-9]{6}');
          } finally {
            ssr.cleanup();
          }
        });

        it('omits the hidden validation pattern when set to `none`', () => {
          render(OTPFieldRootUpstreamHost, { name: 'otp', validationType: 'none' });

          const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
          expect(hiddenInput).not.toBeNull();
          expect(hiddenInput).not.toHaveAttribute('pattern');
        });

        it('allows a custom inputMode when validation is set to `none`', () => {
          render(OTPFieldRootUpstreamHost, {
            name: 'otp',
            validationType: 'none',
            inputMode: 'numeric',
          });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

          expect(firstInput).toHaveAttribute('inputmode', 'numeric');
          expect(hiddenInput).toHaveAttribute('inputmode', 'numeric');
        });

        it('allows overriding the built-in inputMode when needed', () => {
          render(OTPFieldRootUpstreamHost, {
            name: 'otp',
            validationType: 'numeric',
            inputMode: 'text',
          });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

          expect(firstInput).toHaveAttribute('inputmode', 'text');
          expect(hiddenInput).toHaveAttribute('inputmode', 'text');
        });
      });
    });

    describe('prop: normalizeValue', () => {
      it('supports custom normalization when `validationType` is `none`', async () => {
        render(OTPFieldRootUpstreamHost, {
          validationType: 'none',
          normalizeValue: (v: string) => v.replace(/[^a-zA-Z0-9]/g, '').toUpperCase(),
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: 'ab-12 cd' } });

        expect(getValues()).toBe('AB12CD');
      });

      it('composes with built-in validation and advances focus', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
          render(OTPFieldRootUpstreamHost, {
            validationType: 'alphanumeric',
            normalizeValue: (v: string) => v.toUpperCase(),
          });

          const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(inputs[0]!, { target: { value: 'a!' } });

          expect(getValues()).toBe('A');
          expect(inputs[1]).toHaveFocus();
          expect(warnSpy).not.toHaveBeenCalled();
        } finally {
          warnSpy.mockRestore();
        }
      });

      it('composes built-in validation and custom normalization for pasted values', () => {
        render(OTPFieldRootUpstreamHost, {
          validationType: 'alphanumeric',
          normalizeValue: (v: string) => v.toUpperCase(),
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, 'ab-12 cd!');

        expect(getValues()).toBe('AB12CD');
      });

      it('composes built-in validation and custom normalization from a non-first slot', async () => {
        render(OTPFieldRootUpstreamHost, {
          defaultValue: '12',
          validationType: 'alphanumeric',
          normalizeValue: (v: string) => v.toUpperCase(),
        });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        inputs[2]!.focus();
        flushSync();

        await fireEvent.change(inputs[2]!, { target: { value: 'a!' } });

        expect(getValues()).toBe('12A');
        expect(inputs[3]).toHaveFocus();
      });
    });

    describe('prop: onValueChange', () => {
      it('fires `input-change` when typing', async () => {
        const onValueChange = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueChange });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '1' } });

        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0]?.[0]).toBe('1');
        expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires `input-clear` when clearing a slot by input', async () => {
        const onValueChange = vi.fn();
        render(OTPFieldRootUpstreamHost, { defaultValue: '1', onValueChange });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '' } });

        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0]?.[0]).toBe('');
        expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputClear);
      });
    });

    describe('prop: onValueInvalid', () => {
      it('fires when typing is normalized before the OTP value updates', async () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueInvalid });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '1a' } });

        expect(getValues()).toBe('1');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1a');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires when custom normalization removes characters', async () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          validationType: 'none',
          inputMode: 'numeric',
          normalizeValue: (v: string) => v.replace(/[^0-3]/g, ''),
          onValueInvalid,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '1209' } });

        expect(getValues()).toBe('120');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1209');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires when custom normalization removes characters after built-in validation', async () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          validationType: 'numeric',
          normalizeValue: (v: string) => v.replace(/[^0-3]/g, ''),
          onValueInvalid,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '1209' } });

        expect(getValues()).toBe('120');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1209');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires when built-in validation removes characters before custom normalization expands the value', async () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          validationType: 'numeric',
          normalizeValue: (v: string) => (v === '1' ? '12' : v),
          onValueInvalid,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '1a' } });

        expect(getValues()).toBe('12');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1a');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires when custom normalization removes all characters after built-in validation', async () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          validationType: 'numeric',
          normalizeValue: () => '',
          onValueInvalid,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '1' } });

        expect(getValues()).toBe('');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires `input-paste` when pasted text is normalized before the OTP value updates', () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueInvalid });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, '12a34');

        expect(getValues()).toBe('1234');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('12a34');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
      });

      it('fires `input-paste` when custom normalization removes characters after built-in validation', () => {
        const onValueInvalid = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          validationType: 'numeric',
          normalizeValue: (v: string) => v.replace(/[^0-3]/g, ''),
          onValueInvalid,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, '1209');

        expect(getValues()).toBe('120');
        expect(onValueInvalid).toHaveBeenCalledTimes(1);
        expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1209');
        expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
      });
    });

    describe('prop: onValueComplete', () => {
      it('fires when typing completes the OTP', async () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueComplete });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(onValueComplete).toHaveBeenCalledTimes(1);
        expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
        expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      });

      it('fires `input-paste` when pasting completes the OTP', () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueComplete });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, '123456');

        expect(onValueComplete).toHaveBeenCalledTimes(1);
        expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
        expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
      });

      it('fires `input-paste` when a complete paste replaces a complete OTP', () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueComplete });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, '123456');
        pasteText(firstInput!, '654321');
        pasteText(firstInput!, '654321');

        expect(onValueComplete).toHaveBeenCalledTimes(3);
        expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
        expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
        expect(onValueComplete.mock.calls[1]?.[0]).toBe('654321');
        expect(onValueComplete.mock.calls[1]?.[1].reason).toBe(REASONS.inputPaste);
        expect(onValueComplete.mock.calls[2]?.[0]).toBe('654321');
        expect(onValueComplete.mock.calls[2]?.[1].reason).toBe(REASONS.inputPaste);
      });

      it('fires `input-paste` when pasting into a middle slot completes the OTP', () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, { defaultValue: '12', onValueComplete });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        inputs[2]!.focus();
        flushSync();

        pasteText(inputs[2]!, '3456');

        expect(onValueComplete).toHaveBeenCalledTimes(1);
        expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
        expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
      });

      it('does not fire when a completion-making paste is canceled', () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          onValueChange: (_val: string, eventDetails: OTPFieldRootChangeEventDetails) => {
            eventDetails.cancel();
          },
          onValueComplete,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, '123456');

        expect(onValueComplete).not.toHaveBeenCalled();
      });

      it('does not fire before the OTP becomes complete', async () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueComplete });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '12345' } });

        expect(onValueComplete).not.toHaveBeenCalled();
      });

      it('does not fire later for a stale controlled completion attempt', async () => {
        vi.useFakeTimers();

        try {
          const onValueComplete = vi.fn();
          render(OTPFieldRootUpstreamHost, {
            scenario: 'stale-controlled-complete',
            onValueComplete,
          });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(firstInput!, { target: { value: '123456' } });

          vi.runAllTimers();
          flushSync();

          await fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));

          expect(onValueComplete).not.toHaveBeenCalled();
        } finally {
          vi.useRealTimers();
        }
      });

      it('fires after an asynchronously accepted controlled completion', async () => {
        vi.useFakeTimers();

        try {
          const onValueComplete = vi.fn();
          render(OTPFieldRootUpstreamHost, {
            scenario: 'async-controlled-complete',
            onValueComplete,
          });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(firstInput!, { target: { value: '123456' } });

          vi.runAllTimers();
          flushSync();

          expect(onValueComplete).toHaveBeenCalledTimes(1);
          expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
          expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
        } finally {
          vi.useRealTimers();
        }
      });

      it('does not fire again when a controlled value changes from one complete value to another', async () => {
        const onValueComplete = vi.fn();
        render(OTPFieldRootUpstreamHost, {
          scenario: 'controlled-complete-to-complete',
          onValueComplete,
        });

        await fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));
        expect(onValueComplete).not.toHaveBeenCalled();
      });
    });
  });

  describe('Field', () => {
    it('associates Field.Label with the first slot', () => {
      render(OTPFieldRootUpstreamHost, { scenario: 'field-label' });

      const label = screen.getByText('Verification code');
      const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

      expect(label).toHaveAttribute('for', firstInput!.id);
    });

    it('combines external and Field descriptions in order without repeating IDs', () => {
      render(OTPFieldRootUpstreamHost, { scenario: 'field-description' });

      const label = screen.getByTestId('label');
      const group = screen.getByRole('group', {
        name: 'Verification code',
        description: 'Use your backup phone. Enter the code. It expires in five minutes.',
      });

      expect(group).toHaveAttribute('aria-labelledby', label.id);
      expect(group).toHaveAttribute('aria-describedby', 'external-description 説明 expiry');
    });

    it('validates the latest value only after focus leaves the OTP field in onBlur mode', async () => {
      const validate = vi.fn(() => null);
      render(OTPFieldRootUpstreamHost, { scenario: 'field-onblur-validation', validate });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      inputs[0]!.focus();
      flushSync();
      await fireEvent.change(inputs[0]!, { target: { value: '1' } });

      await fireEvent.blur(inputs[1]!, { relatedTarget: inputs[2] });
      expect(validate).not.toHaveBeenCalled();

      await fireEvent.blur(inputs[1]!, {
        relatedTarget: screen.getByRole('button', { name: 'Outside' }),
      });

      expect(validate).toHaveBeenCalledTimes(1);
      expect(validate.mock.calls[0]).toEqual(['1', { otp: '1' }]);
    });
  });

  describe('accessibility', () => {
    it('forwards root `aria-describedby` to the group', () => {
      render(OTPFieldRootUpstreamHost, { ariaDescribedBy: 'description-id' });
      expect(screen.getByRole('group')).toHaveAttribute('aria-describedby', 'description-id');
    });

    it('omits aria-describedby when there are no description IDs', async () => {
      const { rerender } = render(OTPFieldRootUpstreamHost);
      const group = screen.getByRole('group');
      expect(group).not.toHaveAttribute('aria-describedby');

      await rerender({ ariaDescribedBy: ' \t\n ' });
      expect(group).not.toHaveAttribute('aria-describedby');
    });

    it('forwards root `aria-labelledby` to the group only', () => {
      render(OTPFieldRootUpstreamHost, { scenario: 'root-aria-labelledby' });

      const group = screen.getByRole('group', { name: 'Verification code' });
      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

      expect(group).toHaveAttribute('aria-labelledby', 'label-id');
      inputs.forEach((input) => {
        expect(input).not.toHaveAttribute('aria-labelledby', 'label-id');
      });
    });

    describe('prop: autoComplete', () => {
      it('applies the default autocomplete to the first slot only', () => {
        render(OTPFieldRootUpstreamHost);

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        expect(inputs[0]).toHaveAttribute('autocomplete', 'one-time-code');
        expect(inputs[1]).toHaveAttribute('autocomplete', 'off');
      });

      it('allows overriding the autocomplete attribute', () => {
        render(OTPFieldRootUpstreamHost, { autoComplete: 'off', name: 'otp' });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

        expect(inputs[0]).toHaveAttribute('autocomplete', 'off');
        expect(hiddenInput).toHaveAttribute('autocomplete', 'off');
      });
    });
  });

  describe('prop: disabled', () => {
    it('disables every slot and prevents value changes', async () => {
      const onValueChange = vi.fn();
      render(OTPFieldRootUpstreamHost, { disabled: true, onValueChange });

      const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
      expect(firstInput).toBeDisabled();
      expect(screen.getByRole('group')).toHaveAttribute('data-disabled', '');

      await fireEvent.change(firstInput!, { target: { value: '1' } });

      expect(getValues()).toBe('');
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('prop: readOnly', () => {
    it('marks every slot as readonly and prevents value changes', async () => {
      const onValueChange = vi.fn();
      render(OTPFieldRootUpstreamHost, { readOnly: true, onValueChange });

      const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
      expect(firstInput).toHaveAttribute('readonly');
      expect(screen.getByRole('group')).toHaveAttribute('data-readonly', '');

      await fireEvent.change(firstInput!, { target: { value: '1' } });

      expect(getValues()).toBe('');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('tracks focus state when a readonly slot receives focus', () => {
      render(OTPFieldRootUpstreamHost, { readOnly: true });

      const root = screen.getByRole('group');
      const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

      firstInput!.focus();
      flushSync();

      expect(root).toHaveAttribute('data-focused', '');
    });
  });

  describe('prop: mask', () => {
    describe('native masking', () => {
      it('renders password slot inputs when enabled', () => {
        render(OTPFieldRootUpstreamHost, { defaultValue: '123', mask: true });
        expect(document.querySelectorAll('input[type="password"]')).toHaveLength(6);
      });
    });

    describe('slot overrides', () => {
      it('allows overriding the input type on individual slots', () => {
        render(OTPFieldRootUpstreamHost, { scenario: 'mask-slot-override' });
        expect(screen.getByRole('textbox')).toHaveAttribute('type', 'tel');
      });
    });
  });

  describe('interactions', () => {
    describe('typing', () => {
      it('fills consecutive slots when typing multiple characters into the first input', async () => {
        render(OTPFieldRootUpstreamHost);

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(getValues()).toBe('123456');
      });

      it('replaces consecutive slots when typing multiple characters into a later input', async () => {
        render(OTPFieldRootUpstreamHost, { defaultValue: '123456' });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(inputs[2]!, { target: { value: '99' } });

        expect(getValues()).toBe('129956');
      });
    });

    describe('pasting', () => {
      it('fills consecutive slots when pasting a code', () => {
        const onValueChange = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueChange });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        pasteText(firstInput!, '123456');

        expect(getValues()).toBe('123456');
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0]?.[0]).toBe('123456');
        expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
      });
    });

    describe('external value changes', () => {
      it.each([
        { name: 'cleared', nextValue: '', expectedIndex: 0 },
        { name: 'shortened', nextValue: '12', expectedIndex: 2 },
      ])(
        'moves focus to the first empty slot when a controlled value is $name while focused',
        async ({ nextValue, expectedIndex }) => {
          const onValueChange = vi.fn();
          const { rerender } = render(OTPFieldRootUpstreamHost, {
            value: '111111',
            onValueChange,
          });

          const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
          inputs[5]!.focus();
          flushSync();

          expect(inputs[5]).toHaveFocus();

          await rerender({ value: nextValue, onValueChange });

          expect(inputs[expectedIndex]).toHaveFocus();
          expect(inputs[expectedIndex]).toHaveAttribute('tabindex', '0');
          expect(inputs[5]).toHaveAttribute('tabindex', '-1');
        },
      );

      it('keeps focus on the tab stop when leading slots unmount as the value is cleared', async () => {
        const onValueChange = vi.fn();
        const { rerender } = render(OTPFieldRootUpstreamHost, {
          scenario: 'trailing-slots',
          length: 6,
          value: '123456',
          onValueChange,
        });

        const lastInput = screen.getAllByRole<HTMLInputElement>('textbox')[5]!;
        lastInput.focus();
        flushSync();

        expect(lastInput).toHaveFocus();

        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          await rerender({
            scenario: 'trailing-slots',
            length: 3,
            value: '',
            onValueChange,
          });
        } finally {
          warnSpy.mockRestore();
        }

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        expect(inputs).toHaveLength(3);
        expect(inputs[0]).toHaveFocus();
        expect(inputs[0]).toHaveAttribute('tabindex', '0');
        expect(inputs[2]).toHaveAttribute('tabindex', '-1');
      });

      it('keeps focus on a slot that is still reachable after a controlled value shrinks', async () => {
        const onValueChange = vi.fn();
        const { rerender } = render(OTPFieldRootUpstreamHost, {
          value: '111111',
          onValueChange,
        });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        inputs[1]!.focus();
        flushSync();

        await rerender({ value: '111', onValueChange });

        expect(inputs[1]).toHaveFocus();
      });

      it('does not move focus into the field when the value is cleared while focus is outside', async () => {
        render(OTPFieldRootUpstreamHost, { scenario: 'external-clear-button' });

        const button = screen.getByRole('button', { name: 'Clear' });
        button.focus();
        flushSync();

        await fireEvent.click(button);

        expect(getValues()).toBe('');
        expect(button).toHaveFocus();
      });

      it('accepts typing and Backspace after a controlled clear while focused', async () => {
        vi.useFakeTimers();

        try {
          render(OTPFieldRootUpstreamHost, { scenario: 'external-clear-timeout' });

          const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
          inputs[0]!.focus();
          flushSync();

          await fireEvent.change(inputs[0]!, { target: { value: '111111' } });
          expect(inputs[5]).toHaveFocus();

          vi.advanceTimersByTime(300);
          flushSync();

          expect(getValues()).toBe('');
          expect(inputs[0]).toHaveFocus();

          await fireEvent.change(inputs[0]!, { target: { value: '9' } });
          expect(inputs[1]).toHaveFocus();

          await fireEvent.change(inputs[1]!, { target: { value: '8' } });
          expect(getValues()).toBe('98');
          expect(inputs[2]).toHaveFocus();

          await fireEvent.keyDown(inputs[2]!, { key: 'Backspace' });
          expect(inputs[1]).toHaveFocus();

          await fireEvent.keyDown(inputs[1]!, { key: 'Backspace' });
          expect(getValues()).toBe('');
          expect(inputs[0]).toHaveFocus();
        } finally {
          vi.useRealTimers();
        }
      });
    });

    describe('keyboard', () => {
      it('removes a character and moves focus to the previous slot with backspace', async () => {
        const onValueChange = vi.fn();
        render(OTPFieldRootUpstreamHost, { defaultValue: '1234', onValueChange });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        inputs[1]!.focus();
        flushSync();

        await fireEvent.keyDown(inputs[1]!, { key: 'Backspace' });

        expect(getValues()).toBe('134');
        expect(document.activeElement).toBe(inputs[0]);
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0]?.[0]).toBe('134');
        expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.keyboard);
      });

      it('does not fire `onValueChange` for Delete on an empty slot', async () => {
        const onValueChange = vi.fn();
        render(OTPFieldRootUpstreamHost, { defaultValue: '1', onValueChange });

        const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
        inputs[1]!.focus();
        flushSync();

        await fireEvent.keyDown(inputs[1]!, { key: 'Delete' });

        expect(getValues()).toBe('1');
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('does not fire `onValueChange` for Backspace on an already-empty first slot', async () => {
        const onValueChange = vi.fn();
        render(OTPFieldRootUpstreamHost, { onValueChange });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        firstInput!.focus();
        flushSync();

        await fireEvent.keyDown(firstInput!, { key: 'Backspace' });

        expect(getValues()).toBe('');
        expect(document.activeElement).toBe(firstInput);
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('does not move focus later for a stale controlled change', async () => {
        vi.useFakeTimers();

        try {
          render(OTPFieldRootUpstreamHost, { scenario: 'stale-controlled-focus' });

          const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
          inputs[0]!.focus();
          flushSync();

          await fireEvent.change(inputs[0]!, { target: { value: '1' } });

          vi.runAllTimers();
          flushSync();

          await fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));

          expect(document.activeElement).toBe(inputs[0]);
        } finally {
          vi.useRealTimers();
        }
      });

      it('moves focus after an asynchronously accepted controlled change', async () => {
        vi.useFakeTimers();

        try {
          render(OTPFieldRootUpstreamHost, { scenario: 'async-controlled-focus' });

          const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
          inputs[0]!.focus();
          flushSync();

          await fireEvent.change(inputs[0]!, { target: { value: '1' } });

          vi.runAllTimers();
          flushSync();

          expect(document.activeElement).toBe(inputs[1]);
        } finally {
          vi.useRealTimers();
        }
      });
    });
  });

  describe('Form', () => {
    it('blocks form submission while the code is incomplete', () => {
      render(OTPFieldRootUpstreamHost, {
        scenario: 'native-form',
        defaultValue: '123',
        name: 'otp',
        required: true,
      });

      expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(false);
    });

    it('allows form submission when the code is complete', () => {
      render(OTPFieldRootUpstreamHost, {
        scenario: 'native-form',
        defaultValue: '123456',
        name: 'otp',
        required: true,
      });

      expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(true);
    });

    it('renders the hidden validation input with the provided name', () => {
      render(OTPFieldRootUpstreamHost, { name: 'otp' });
      expect(document.querySelector('input[name="otp"]')).not.toBeNull();
    });

    it('redirects hidden validation input focus to the first visible slot', () => {
      render(OTPFieldRootUpstreamHost, { name: 'otp' });

      const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
      const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
      expect(hiddenInput).not.toBeNull();

      hiddenInput!.focus();
      flushSync();

      expect(firstInput).toHaveFocus();
    });

    it('accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared', async () => {
      const onValueChange = vi.fn();
      const onValueInvalid = vi.fn();

      render(OTPFieldRootUpstreamHost, { name: 'otp', onValueChange, onValueInvalid });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
      const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
      expect(hiddenInput).not.toBeNull();

      await fireEvent.change(hiddenInput!, { target: { value: '123456' } });

      expect(getValues()).toBe('123456');
      expect(inputs[5]).toHaveFocus();
      expect(onValueInvalid).not.toHaveBeenCalled();

      await fireEvent.change(hiddenInput!, { target: { value: '' } });

      expect(getValues()).toBe('');
      expect(inputs[0]).toHaveFocus();
      expect(inputs[0]).toHaveAttribute('tabindex', '0');
      expect(inputs[5]).toHaveAttribute('tabindex', '-1');
      expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(['123456', '']);
      expect(onValueInvalid).not.toHaveBeenCalled();
    });

    it('uses zero-size pinned hidden input without a name and grows it to 1px on invalid', async () => {
      render(OTPFieldRootUpstreamHost);
      const hiddenInput = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
      expect(hiddenInput).not.toBeNull();
      expect(hiddenInput!.style.width).toBe('0px');
      expect(hiddenInput!.style.height).toBe('0px');

      await fireEvent.invalid(hiddenInput!);
      expect(hiddenInput!.style.width).toBe('1px');
      expect(hiddenInput!.style.height).toBe('1px');
    });

    it('handles password manager autofill through the hidden input', async () => {
      const onValueChange = vi.fn();
      const onValueInvalid = vi.fn();
      const onValueComplete = vi.fn();

      render(OTPFieldRootUpstreamHost, {
        name: 'otp',
        onValueChange,
        onValueInvalid,
        onValueComplete,
      });

      const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
      expect(hiddenInput).not.toBeNull();

      await fireEvent.change(hiddenInput!, { target: { value: '12a34b56' } });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

      expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
      expect(document.activeElement).toBe(inputs[5]);
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe('123456');
      expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      expect(onValueInvalid).toHaveBeenCalledTimes(1);
      expect(onValueInvalid.mock.calls[0]?.[0]).toBe('12a34b56');
      expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      expect(onValueComplete.mock.calls.length).toBe(1);
      expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
      expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
    });

    it('composes validation and custom normalization during hidden input autofill', async () => {
      const onValueChange = vi.fn();
      const onValueInvalid = vi.fn();
      const onValueComplete = vi.fn();

      render(OTPFieldRootUpstreamHost, {
        name: 'otp',
        validationType: 'alphanumeric',
        normalizeValue: (v: string) => v.toUpperCase(),
        onValueChange,
        onValueInvalid,
        onValueComplete,
      });

      const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
      expect(hiddenInput).not.toBeNull();

      await fireEvent.change(hiddenInput!, { target: { value: 'ab-12 cd!' } });

      const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

      expect(inputs.map((input) => input.value)).toEqual(['A', 'B', '1', '2', 'C', 'D']);
      expect(document.activeElement).toBe(inputs[5]);
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe('AB12CD');
      expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      expect(onValueInvalid).toHaveBeenCalledTimes(1);
      expect(onValueInvalid.mock.calls[0]?.[0]).toBe('ab-12 cd!');
      expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
      expect(onValueComplete.mock.calls.length).toBe(1);
      expect(onValueComplete.mock.calls[0]?.[0]).toBe('AB12CD');
      expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
    });

    it.each([
      { lockState: 'readOnly', ariaInvalid: 'true' },
      { lockState: 'disabled', ariaInvalid: null },
    ] as const)(
      'ignores hidden-input autofill when $lockState inside Field',
      async ({ lockState, ariaInvalid }) => {
        const onValueChange = vi.fn();
        const onValueInvalid = vi.fn();
        const onValueComplete = vi.fn();

        render(OTPFieldRootUpstreamHost, {
          scenario: 'base-form-errors-lock',
          readOnly: lockState === 'readOnly',
          disabled: lockState === 'disabled',
          onValueChange,
          onValueInvalid,
          onValueComplete,
        });

        const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
        expect(hiddenInput).not.toBeNull();
        expect(screen.getByTestId('error')).toHaveTextContent('test');

        const inputs = screen.getAllByRole('textbox');
        expect(inputs.map((input) => input.getAttribute('aria-invalid'))).toEqual(
          inputs.map(() => ariaInvalid),
        );

        await fireEvent.change(hiddenInput!, { target: { value: '12a34b56' } });

        expect(getValues()).toBe('');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueInvalid).not.toHaveBeenCalled();
        expect(onValueComplete).not.toHaveBeenCalled();
        expect(screen.getByTestId('error')).toHaveTextContent('test');
      },
    );

    it.each([{ lockState: 'readOnly' }, { lockState: 'disabled' }] as const)(
      'ignores hidden-input autofill when $lockState outside Field',
      async ({ lockState }) => {
        const onValueChange = vi.fn();
        const onValueInvalid = vi.fn();
        const onValueComplete = vi.fn();

        render(OTPFieldRootUpstreamHost, {
          readOnly: lockState === 'readOnly',
          disabled: lockState === 'disabled',
          name: 'otp',
          onValueChange,
          onValueInvalid,
          onValueComplete,
        });

        const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
        expect(hiddenInput).not.toBeNull();

        const inputs = screen.getAllByRole('textbox');
        expect(inputs.map((input) => input.getAttribute('aria-invalid'))).toEqual(
          inputs.map(() => null),
        );

        await fireEvent.change(hiddenInput!, { target: { value: '12a34b56' } });

        expect(getValues()).toBe('');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueInvalid).not.toHaveBeenCalled();
        expect(onValueComplete).not.toHaveBeenCalled();
      },
    );

    describe('prop: autoSubmit', () => {
      it('does not auto-submit the owning form when the OTP becomes complete by default', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'native-form-autosubmit',
          onSubmit: handleSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(getValues()).toBe('123456');
        expect(handleSubmit).not.toHaveBeenCalled();
      });

      it('submits its own form when an unscoped control in another form mounts later', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });
        const handleOtherSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'native-form-two-forms-unscoped',
          onSubmit: handleSubmit,
          onOtherSubmit: handleOtherSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleOtherSubmit).not.toHaveBeenCalled();
      });

      it('submits the hidden input form when the inputs are portaled', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'native-form-portaled-inputs',
          onSubmit: handleSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        expect(firstInput!.form).toBe(null);

        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(handleSubmit).toHaveBeenCalledTimes(1);
      });

      it('submits the completed named OTP value from the owning form when enabled', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
          expect(new FormData(event.currentTarget as HTMLFormElement).get('otp')).toBe('123456');
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'native-form-autosubmit',
          name: 'otp',
          required: true,
          autoSubmit: true,
          onSubmit: handleSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(getValues()).toBe('123456');
        expect(handleSubmit).toHaveBeenCalledTimes(1);
      });

      it('keeps the completed value when the owning form has no requestSubmit method', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });
        const onValueComplete = vi.fn();

        render(OTPFieldRootUpstreamHost, {
          scenario: 'native-form-no-requestsubmit',
          onSubmit: handleSubmit,
          onValueComplete,
        });

        const form = screen.getByRole<HTMLFormElement>('form', { name: 'verification' });
        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        Object.defineProperty(form, 'requestSubmit', { configurable: true, value: undefined });

        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(getValues()).toBe('123456');
        expect(onValueComplete).toHaveBeenCalledTimes(1);
        expect(handleSubmit).not.toHaveBeenCalled();
      });

      it('auto-submits a Base UI Form without lifecycle errors', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
          render(OTPFieldRootUpstreamHost, {
            scenario: 'base-form-autosubmit',
            onSubmit: handleSubmit,
          });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(firstInput!, { target: { value: '123456' } });

          expect(getValues()).toBe('123456');
          expect(handleSubmit).toHaveBeenCalledTimes(1);
          expect(consoleErrorSpy).not.toHaveBeenCalled();
        } finally {
          consoleErrorSpy.mockRestore();
        }
      });

      it('blocks invalid Base UI Form auto-submit without lifecycle errors', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
          render(OTPFieldRootUpstreamHost, {
            scenario: 'base-form-invalid-autosubmit',
            onSubmit: handleSubmit,
          });

          const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
          await fireEvent.change(firstInput!, { target: { value: '123456' } });

          expect(getValues()).toBe('123456');
          expect(handleSubmit).not.toHaveBeenCalled();
          expect(screen.getByTestId('error')).toHaveTextContent('Invalid OTP');
          expect(consoleErrorSpy).not.toHaveBeenCalled();
        } finally {
          consoleErrorSpy.mockRestore();
        }
      });

      it('keeps focus on the first invalid field when auto-submit is blocked', async () => {
        render(OTPFieldRootUpstreamHost, { scenario: 'base-form-focus-first-invalid' });

        const emailInput = screen.getByRole('textbox', { name: 'Email' });
        const otpInputs = screen
          .getAllByRole<HTMLInputElement>('textbox')
          .filter((input) => input !== emailInput);

        await fireEvent.change(otpInputs[0]!, { target: { value: '123456' } });

        expect(emailInput).toHaveAttribute('aria-invalid', 'true');
        expect(emailInput).toHaveFocus();
      });

      it('does not submit the owning form before the OTP becomes complete when enabled', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'native-form-autosubmit',
          autoSubmit: true,
          onSubmit: handleSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '12345' } });

        expect(getValues()).toBe('12345');
        expect(handleSubmit).not.toHaveBeenCalled();
      });
    });

    describe('prop: form', () => {
      it('submits an associated external form when used with `autoSubmit`', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
          expect(new FormData(event.currentTarget as HTMLFormElement).get('otp')).toBe('123456');
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'external-form-autosubmit',
          onSubmit: handleSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(getValues()).toBe('123456');
        expect(handleSubmit).toHaveBeenCalledTimes(1);
      });

      it('does not submit an ancestor form when the explicit form id is not a form', async () => {
        const handleSubmit = vi.fn((event: SubmitEvent) => {
          event.preventDefault();
        });

        render(OTPFieldRootUpstreamHost, {
          scenario: 'external-non-form-autosubmit',
          onSubmit: handleSubmit,
        });

        const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
        await fireEvent.change(firstInput!, { target: { value: '123456' } });

        expect(getValues()).toBe('123456');
        expect(handleSubmit).not.toHaveBeenCalled();
      });
    });

    describe('server-side rendering', () => {
      it('renders visible inputs with unique IDs', async () => {
        const ssr = await renderToStringInDom({
          dataTestId: 'root',
          id: 'verification-code',
        });
        try {
          const inputs = screen.getByTestId('root').querySelectorAll('input');
          expect(Array.from(inputs, (input) => input.id)).toEqual([
            'verification-code',
            'verification-code-2',
            'verification-code-3',
            'verification-code-4',
            'verification-code-5',
            'verification-code-6',
          ]);
        } finally {
          ssr.cleanup();
        }
      });

      it('renders a hidden validation input with the provided length', async () => {
        const ssr = await renderToStringInDom({ name: 'otp', required: true });
        try {
          const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');
          expect(hiddenInput).not.toBeNull();
          expect(hiddenInput).toHaveAttribute('minlength', '6');
          expect(hiddenInput).toHaveAttribute('maxlength', '6');
          expect(hiddenInput).toHaveAttribute('pattern', '\\d{6}');
        } finally {
          ssr.cleanup();
        }
      });
    });
  });

  describe('[data-focused] without a blur event', () => {
    it('is removed when the focused field becomes disabled', async () => {
      const { rerender } = render(OTPFieldRootUpstreamHost, {
        scenario: 'focused-without-blur',
        firstMounted: true,
        firstDisabled: false,
      });

      screen.getAllByRole<HTMLInputElement>('textbox')[0]!.focus();
      flushSync();

      expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
      expect(screen.getByTestId('first')).toHaveAttribute('data-focused', '');

      await rerender({
        scenario: 'focused-without-blur',
        firstMounted: true,
        firstDisabled: true,
      });

      expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      expect(screen.getByTestId('first')).not.toHaveAttribute('data-focused');
    });

    it('is removed when the focused field unmounts', async () => {
      const { rerender } = render(OTPFieldRootUpstreamHost, {
        scenario: 'focused-without-blur',
        firstMounted: true,
        firstDisabled: false,
      });

      screen.getAllByRole<HTMLInputElement>('textbox')[0]!.focus();
      flushSync();

      expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

      await rerender({
        scenario: 'focused-without-blur',
        firstMounted: false,
        firstDisabled: false,
      });

      expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
    });

    it('is kept when a previously focused slot unmounts after focus moves to a sibling', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        const { rerender } = render(OTPFieldRootUpstreamHost, {
          scenario: 'focused-slot-move-unmount',
          firstMounted: true,
        });
        const [first, second] = screen.getAllByRole<HTMLInputElement>('textbox');

        first!.focus();
        flushSync();
        second!.focus();
        flushSync();

        expect(second).toHaveFocus();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
        expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');

        await rerender({ scenario: 'focused-slot-move-unmount', firstMounted: false });

        expect(second).toHaveFocus();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
        expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('is removed when the focused slot unmounts but its field remains', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        const { rerender } = render(OTPFieldRootUpstreamHost, {
          scenario: 'focused-slot-unmount',
          firstMounted: true,
        });

        screen.getAllByRole<HTMLInputElement>('textbox')[0]!.focus();
        flushSync();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
        expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');

        await rerender({ scenario: 'focused-slot-unmount', firstMounted: false });

        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
        expect(screen.getByTestId('otp')).not.toHaveAttribute('data-focused');
      } finally {
        warnSpy.mockRestore();
      }
    });
  });

  it('updates standalone filled and focused state on the root', async () => {
    render(OTPFieldRootUpstreamHost, { dataTestId: 'root' });

    const root = screen.getByTestId('root');
    const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

    expect(root).not.toHaveAttribute('data-filled');
    expect(root).not.toHaveAttribute('data-focused');

    firstInput!.focus();
    flushSync();

    expect(root).toHaveAttribute('data-focused', '');

    await fireEvent.change(firstInput!, { target: { value: '1' } });
    expect(root).toHaveAttribute('data-filled', '');

    await fireEvent.blur(firstInput!);
    expect(root).not.toHaveAttribute('data-focused');
  });

  it('sets `data-complete` when all slots are filled', () => {
    render(OTPFieldRootUpstreamHost, { dataTestId: 'root', defaultValue: '123456' });
    expect(screen.getByTestId('root')).toHaveAttribute('data-complete', '');
  });

  it('renders a fallback hidden input id when name is not provided', () => {
    render(OTPFieldRootUpstreamHost, { id: 'verification-code' });
    expect(document.querySelector('#verification-code-hidden-input')).not.toBeNull();
  });

  it('warns when length does not match the rendered input count', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(OTPFieldRootUpstreamHost, { scenario: 'mismatch-5-inputs' });

      expect(warnSpy.mock.calls.length).toBe(1);
      expect(warnSpy.mock.calls[0]?.[0]).toContain(
        'Base UI: <OTPField.Root> `length` must match the number of rendered <OTPField.Input /> parts.',
      );
      expect(warnSpy.mock.calls[0]?.[0]).toContain('Received `length={6}` but rendered 5 inputs.');
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('warns with singular input wording when one input is rendered', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(OTPFieldRootUpstreamHost, { scenario: 'mismatch-1-input' });

      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0]?.[0]).toContain('Received `length={2}` but rendered 1 input.');
    } finally {
      warnSpy.mockRestore();
    }
  });

  it.each([0, -1, 3.7, Number.NaN, Number.POSITIVE_INFINITY])(
    'warns when length is not a positive integer (%p)',
    (invalidLength) => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        render(OTPFieldRootUpstreamHost, { scenario: 'invalid-length', length: invalidLength });

        expect(warnSpy).toHaveBeenCalledTimes(1);
        expect(warnSpy.mock.calls[0]?.[0]).toContain(
          `Base UI: <OTPField.Root> \`length\` must be a positive integer. Received \`length={${String(invalidLength)}}\`.`,
        );
      } finally {
        warnSpy.mockRestore();
      }
    },
  );
});
