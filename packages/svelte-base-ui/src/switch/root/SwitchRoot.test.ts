import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Switch } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SwitchRootUpstreamHost from './__fixtures__/SwitchRootUpstreamHost.svelte';

describe('<Switch.Root />', () => {
  describeConformance(Switch.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    renderTag: 'span',
    isButtonLike: true,
  }));

  describe('interactions', () => {
    it('tolerates imperative interaction in its ref callback before the hidden input mounts', () => {
      render(SwitchRootUpstreamHost, { scenario: 'imperative-attach' });
      expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    });

    it('should change its state when clicked', () => {
      render(Switch.Root);
      const switchElement = screen.getByRole('switch');

      expect(switchElement).toHaveAttribute('aria-checked', 'false');

      switchElement.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'true');
    });

    it('should update its state when changed from outside', () => {
      render(SwitchRootUpstreamHost, { scenario: 'controlled-toggle' });
      const switchElement = screen.getByRole('switch');
      const button = screen.getByText('Toggle');

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
      button.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'true');

      button.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
    });

    it('should update its state if the underlying input is toggled', () => {
      render(Switch.Root);
      const switchElement = screen.getByRole('switch');
      const internalInput = screen.getByRole('checkbox', { hidden: true });

      internalInput.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'true');
    });

    it('ignores a hidden input click canceled before Svelte handles it', async () => {
      const handleCheckedChange = vi.fn();
      render(Switch.Root, { onCheckedChange: handleCheckedChange });

      const switchElement = screen.getByRole('switch');
      const input = screen.getByRole('checkbox', { hidden: true });
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      event.preventDefault();

      await fireEvent(input, event);

      expect(handleCheckedChange).not.toHaveBeenCalled();
      expect(switchElement).toHaveAttribute('aria-checked', 'false');
    });

    it.each([{ key: 'Enter' }, { key: 'Space' }])(
      'can be activated with $key key',
      async ({ key }) => {
        const user = userEvent.setup();
        render(Switch.Root);

        const switchEl = screen.getByRole('switch');
        expect(switchEl).toHaveAttribute('aria-checked', 'false');

        await user.keyboard('[Tab]');
        expect(switchEl).toHaveFocus();

        await user.keyboard(`[${key}]`);
        expect(switchEl).toHaveAttribute('aria-checked', 'true');
      },
    );
  });

  describe('extra props', () => {
    it('should override the built-in attributes', () => {
      render(Switch.Root, { role: 'checkbox', 'data-testid': 'switch' });
      expect(screen.getByTestId('switch')).toHaveAttribute('role', 'checkbox');
    });

    it('sets `aria-labelledby` from a sibling label associated with the hidden input', () => {
      render(SwitchRootUpstreamHost, { scenario: 'sibling-label' });

      const label = screen.getByText('Label');
      expect(label.id).not.toBe('');
      expect(screen.getByRole('switch')).toHaveAttribute('aria-labelledby', label.id);
    });

    // Blocked by shared primitive bug: src/internals/labelable-provider/createAriaLabelledBy.svelte.ts:54
    // uses $effect.pre instead of $effect, so it reads labelSource.id before Svelte patches <input id>.
    it('updates fallback `aria-labelledby` when the hidden input id changes', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'dynamic-id-labels' });

      const switchEl = screen.getByRole('switch');
      const labelA = screen.getByText('Label A');

      expect(labelA.id).not.toBe('');
      expect(switchEl).toHaveAttribute('aria-labelledby', labelA.id);

      await fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

      const labelB = screen.getByText('Label B');

      await waitFor(
        () => {
          expect(switchEl).toHaveAttribute('aria-labelledby', labelB.id);
        },
        { timeout: 50 },
      );
      expect(labelB.id).not.toBe('');
      expect(labelB.id).not.toBe(labelA.id);
    });

    it('prefers `aria-label` over an associated label', () => {
      render(SwitchRootUpstreamHost, { scenario: 'prefer-aria-label' });

      const [nativeLabelled, fieldLabelled] = screen.getAllByRole('switch');
      expect(nativeLabelled).not.toHaveAttribute('aria-labelledby');
      expect(nativeLabelled).toHaveAccessibleName('Wi-Fi');
      expect(fieldLabelled).not.toHaveAttribute('aria-labelledby');
      expect(fieldLabelled).toHaveAccessibleName('Bluetooth');
    });
  });

  describe('prop: onCheckedChange', () => {
    it('should call onCheckedChange when clicked', () => {
      const handleChange = vi.fn();
      render(Switch.Root, { onCheckedChange: handleChange });
      const switchElement = screen.getByRole('switch');

      switchElement.click();
      flushSync();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0]![0]).toBe(true);
    });

    it('should report keyboard modifier event properties when calling onCheckedChange', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn(
        (_checked: boolean, eventDetails: { event: Event }) => eventDetails,
      );
      render(Switch.Root, { onCheckedChange: handleChange });
      const switchElement = screen.getByRole('switch');

      await user.keyboard('{Shift>}');
      await user.click(switchElement);
      await user.keyboard('{/Shift}');

      expect(handleChange.mock.calls.length).toBe(1);
      expect((handleChange.mock.results[0]?.value.event as MouseEvent).shiftKey).toBe(true);
    });

    it('does not change state when canceled via a root click', async () => {
      const user = userEvent.setup();
      render(SwitchRootUpstreamHost, { scenario: 'field-cancel' });

      const switchElement = screen.getByTestId('button');
      const input = screen.getByRole<HTMLInputElement>('checkbox', { hidden: true });

      await user.click(switchElement);

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
      expect(input.checked).toBe(false);
      expect(switchElement).not.toHaveAttribute('data-dirty');
      expect(switchElement).not.toHaveAttribute('data-filled');
    });

    it('does not change state when canceled via a hidden input click', async () => {
      const user = userEvent.setup();
      render(SwitchRootUpstreamHost, { scenario: 'field-cancel' });

      const switchElement = screen.getByTestId('button');
      const input = screen.getByRole<HTMLInputElement>('checkbox', { hidden: true });

      await user.click(input);

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
      expect(input.checked).toBe(false);
      expect(switchElement).not.toHaveAttribute('data-dirty');
      expect(switchElement).not.toHaveAttribute('data-filled');
    });
  });

  describe('prop: onclick', () => {
    it('should call onclick when clicked', () => {
      const handleClick = vi.fn();
      render(Switch.Root, { onclick: handleClick });
      const switchElement = screen.getByRole('switch');

      switchElement.click();
      flushSync();

      expect(handleClick.mock.calls.length).toBe(1);
    });

    it.each([false, true])(
      'propagates a single click event to ancestors per user click (nativeButton=%s)',
      async (nativeButton) => {
        const handleParentClick = vi.fn();
        render(SwitchRootUpstreamHost, {
          scenario: 'parent-click',
          nativeButton,
          onParentClick: handleParentClick,
        });

        await fireEvent.click(screen.getByRole('switch'));

        expect(handleParentClick).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
      },
    );

    it.each([false, true])(
      'does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)',
      async (nativeButton) => {
        const handleParentClick = vi.fn();
        render(SwitchRootUpstreamHost, {
          scenario: 'parent-click',
          nativeButton,
          onParentClick: handleParentClick,
          onclick: (event: MouseEvent) => event.stopPropagation(),
        });

        await fireEvent.click(screen.getByRole('switch'));

        expect(handleParentClick).toHaveBeenCalledTimes(0);
        expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
      },
    );
  });

  describe('prop: disabled', () => {
    it('uses aria-disabled instead of HTML disabled', () => {
      render(Switch.Root, { disabled: true });
      expect(screen.getByRole('switch')).not.toHaveAttribute('disabled');
      expect(screen.getByRole('switch')).toHaveAttribute('aria-disabled', 'true');
    });

    it('should not have the `disabled` attribute when `disabled` is not set', () => {
      render(Switch.Root);
      expect(screen.getByRole('switch')).not.toHaveAttribute('disabled');
    });

    it('should not change its state when clicked', () => {
      render(Switch.Root, { disabled: true });
      const switchElement = screen.getByRole('switch');

      expect(switchElement).toHaveAttribute('aria-checked', 'false');

      switchElement.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('prop: readOnly', () => {
    it('should have the `aria-readonly` attribute', () => {
      render(Switch.Root, { readOnly: true });
      expect(screen.getByRole('switch')).toHaveAttribute('aria-readonly', 'true');
    });

    it('should not have the aria attribute when `readOnly` is not set', () => {
      render(Switch.Root);
      expect(screen.getByRole('switch')).not.toHaveAttribute('aria-readonly');
    });

    it('should not change its state when clicked', () => {
      render(Switch.Root, { readOnly: true });
      const switchElement = screen.getByRole('switch');

      expect(switchElement).toHaveAttribute('aria-checked', 'false');

      switchElement.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
    });

    it('should not change its state when its label is clicked', () => {
      render(SwitchRootUpstreamHost, { scenario: 'readonly-wrapping-label' });
      const switchElement = screen.getByRole('switch');

      expect(switchElement).toHaveAttribute('aria-checked', 'false');

      const labelElement = screen.getByTestId('label');

      labelElement.click();
      flushSync();

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('prop: required', () => {
    it('should have the `aria-required` attribute', () => {
      render(Switch.Root, { required: true });
      expect(screen.getByRole('switch')).toHaveAttribute('aria-required', 'true');
    });

    it('should not have the aria attribute when `required` is not set', () => {
      render(Switch.Root);
      expect(screen.getByRole('switch')).not.toHaveAttribute('aria-required');
    });
  });

  describe('prop: inputRef', () => {
    it('should be able to access the native input', () => {
      let capturedInput: HTMLInputElement | null = null;
      render(SwitchRootUpstreamHost, {
        scenario: 'input-ref',
        onInputRef: (el: HTMLInputElement | null) => {
          capturedInput = el;
        },
      });
      const internalInput = screen.getByRole('checkbox', { hidden: true });

      expect(capturedInput).toBe(internalInput);
    });
  });

  it('should place the style hooks on the root and the thumb', async () => {
    const { rerender } = render(SwitchRootUpstreamHost, {
      scenario: 'style-hooks',
      defaultChecked: true,
      disabled: true,
      readOnly: true,
      required: true,
    });

    const switchElement = screen.getByRole('switch');
    const thumb = screen.getByTestId('thumb');

    expect(switchElement).toHaveAttribute('data-checked', '');
    expect(switchElement).toHaveAttribute('data-disabled', '');
    expect(switchElement).toHaveAttribute('data-readonly', '');
    expect(switchElement).toHaveAttribute('data-required', '');

    expect(thumb).toHaveAttribute('data-checked', '');
    expect(thumb).toHaveAttribute('data-disabled', '');
    expect(thumb).toHaveAttribute('data-readonly', '');
    expect(thumb).toHaveAttribute('data-required', '');

    await rerender({
      scenario: 'style-hooks',
      defaultChecked: true,
      disabled: false,
      readOnly: false,
      required: true,
    });
    await fireEvent.click(switchElement);

    expect(switchElement).toHaveAttribute('data-unchecked', '');
    expect(switchElement).not.toHaveAttribute('data-checked');

    expect(thumb).toHaveAttribute('data-unchecked', '');
    expect(thumb).not.toHaveAttribute('data-checked');
  });

  it('should set the name attribute only on the input', () => {
    render(Switch.Root, { name: 'switch-name' });

    const switchElement = screen.getByRole('switch');
    const input = screen.getByRole('checkbox', { hidden: true });

    expect(input).toHaveAttribute('name', 'switch-name');
    expect(switchElement).not.toHaveAttribute('name');
  });

  it('should not set the value attribute by default', () => {
    render(Switch.Root);

    const input = screen.getByRole('checkbox', { hidden: true });

    expect(input).not.toHaveAttribute('value');
  });

  it('should set the value attribute only on the input', () => {
    render(Switch.Root, { value: '1' });

    const switchElement = screen.getByRole('switch');
    const input = screen.getByRole('checkbox', { hidden: true });

    expect(input).toHaveAttribute('value', '1');
    expect(switchElement).not.toHaveAttribute('value');
  });

  describe('with native <label>', () => {
    it('should toggle the switch when a wrapping <label> is clicked', async () => {
      const user = userEvent.setup();
      render(SwitchRootUpstreamHost, { scenario: 'wrapping-label' });

      const switchElement = screen.getByRole('switch');
      expect(switchElement).toHaveAttribute('aria-checked', 'false');

      await user.click(screen.getByTestId('label'));
      expect(switchElement).toHaveAttribute('aria-checked', 'true');
    });

    it('should toggle the switch when a explicitly linked <label> is clicked', async () => {
      const user = userEvent.setup();
      render(SwitchRootUpstreamHost, { scenario: 'explicit-label' });

      const switchElement = screen.getByRole('switch');
      expect(switchElement).toHaveAttribute('aria-checked', 'false');

      await user.click(screen.getByTestId('label'));
      expect(switchElement).toHaveAttribute('aria-checked', 'true');
    });

    it('should associate `id` with the native button when `nativeButton=true`', async () => {
      const user = userEvent.setup();
      render(SwitchRootUpstreamHost, { scenario: 'native-button-label' });

      const switchElement = screen.getByRole('switch');
      expect(switchElement).toHaveAttribute('id', 'mySwitch');

      const hiddenInput = screen.getByRole('checkbox', { hidden: true });
      expect(hiddenInput).not.toHaveAttribute('id', 'mySwitch');

      expect(switchElement).toHaveAttribute('aria-checked', 'false');
      await user.click(screen.getByTestId('label'));
      expect(switchElement).toHaveAttribute('aria-checked', 'true');
    });
  });

  describe('Form', () => {
    it('triggers native HTML validation on submit', async () => {
      const user = userEvent.setup();
      render(SwitchRootUpstreamHost, { scenario: 'form-native-validation' });

      const submit = screen.getByText('Submit');

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(submit);

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');
    });

    it('clears external errors on change', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'form-external-errors' });

      const switchElement = screen.getByTestId('switch');

      expect(switchElement).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('error')).toHaveTextContent('test');

      await fireEvent.click(switchElement);

      expect(switchElement).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('error')).toBe(null);
    });
  });

  describe('Field', () => {
    it('should receive disabled prop from Field.Root', () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-disabled' });

      const switchElement = screen.getByRole('switch');
      expect(switchElement).toHaveAttribute('data-disabled');
    });

    it('should receive name prop from Field.Root', () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-name' });

      const input = screen.getByRole('checkbox', { hidden: true });
      expect(input).toHaveAttribute('name', 'field-switch');
    });

    it('[data-touched]', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-basic' });

      const button = screen.getByTestId('button');

      await fireEvent.focus(button);
      await fireEvent.blur(button);

      expect(button).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-basic' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('data-dirty');

      await fireEvent.click(button);

      expect(button).toHaveAttribute('data-dirty', '');
    });

    describe('[data-filled]', () => {
      it('adds [data-filled] attribute when checked after being initially unchecked', async () => {
        render(SwitchRootUpstreamHost, { scenario: 'field-basic' });

        const button = screen.getByTestId('button');

        expect(button).not.toHaveAttribute('data-filled');

        await fireEvent.click(button);

        expect(button).toHaveAttribute('data-filled', '');

        await fireEvent.click(button);

        expect(button).not.toHaveAttribute('data-filled');
      });

      it('clears [data-filled] when a controlled switch remounts unchecked', async () => {
        render(SwitchRootUpstreamHost, { scenario: 'field-remount-unchecked' });

        const root = screen.getByTestId('root');
        expect(root).toHaveAttribute('data-filled', '');

        await fireEvent.click(screen.getByText('clear'));

        expect(root).not.toHaveAttribute('data-filled');
      });

      it('removes [data-filled] attribute when unchecked after being initially checked', async () => {
        render(SwitchRootUpstreamHost, { scenario: 'field-default-checked' });

        const button = screen.getByTestId('button');

        expect(button).toHaveAttribute('data-filled');

        await fireEvent.click(button);

        expect(button).not.toHaveAttribute('data-filled', '');
      });
    });

    it('[data-focused]', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-basic' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('data-focused');

      await fireEvent.focus(button);

      expect(button).toHaveAttribute('data-focused', '');

      await fireEvent.blur(button);

      expect(button).not.toHaveAttribute('data-focused');
    });

    it('does not set [data-focused] when disabled', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-disabled-switch' });

      const button = screen.getByTestId('button');

      await fireEvent.focus(button);

      expect(button).not.toHaveAttribute('data-focused');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused switch becomes disabled', async () => {
        const { rerender } = render(SwitchRootUpstreamHost, {
          scenario: 'field-focused-without-blur',
          firstMounted: true,
          firstDisabled: false,
        });

        const button = screen.getByTestId('first');
        button.focus();
        flushSync();

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
        expect(button).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-without-blur',
          firstMounted: true,
          firstDisabled: true,
        });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
        expect(button).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused switch unmounts', async () => {
        const { rerender } = render(SwitchRootUpstreamHost, {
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
    });

    it('prop: validationMode=onSubmit', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-validation-on-submit' });

      const button = screen.getByRole('switch');
      expect(button).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(screen.getByText('submit'));
      expect(button).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('error')).not.toBe(null);

      await fireEvent.click(button);
      expect(button).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('error')).toBe(null);

      await fireEvent.click(button);
      expect(button).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('error')).not.toBe(null);
    });

    it('prop: validationMode=onChange', async () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-validation-on-change' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(button);

      expect(button).toHaveAttribute('aria-invalid', 'true');
    });

    it('validates once when changed by the user', async () => {
      const user = userEvent.setup();
      const validate = vi.fn((_value: unknown) => null);

      render(SwitchRootUpstreamHost, { scenario: 'field-validate-once', validate });

      await user.click(screen.getByRole('switch'));

      expect(validate).toHaveBeenCalledTimes(1);
      expect(validate.mock.lastCall?.[0]).toBe(true);
    });

    it('revalidates when a controlled value changes externally', async () => {
      const validateSpy = vi.fn((value: unknown) => ((value as boolean) ? 'error' : null));

      render(SwitchRootUpstreamHost, {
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
      render(SwitchRootUpstreamHost, { scenario: 'field-validation-on-blur' });

      const button = screen.getByTestId('button');

      expect(button).not.toHaveAttribute('aria-invalid');

      await fireEvent.click(button);
      await fireEvent.blur(button);

      expect(button).toHaveAttribute('aria-invalid', 'true');
    });

    describe('Field.Label', () => {
      describe('implicit', () => {
        it('sets `for` on the label', async () => {
          render(SwitchRootUpstreamHost, { scenario: 'field-label-implicit' });

          const label = screen.getByTestId('label');
          expect(label.getAttribute('for')).not.toBe(null);

          const input = document.querySelector('input[type="checkbox"]');
          expect(label.getAttribute('for')).toBe(input?.getAttribute('id'));

          const switchEl = screen.getByRole('switch');
          expect(switchEl.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));
          expect(switchEl).toHaveAttribute('aria-checked', 'false');

          await fireEvent.click(label);
          expect(switchEl).toHaveAttribute('aria-checked', 'true');
        });
      });

      describe('explicit association', () => {
        it('when the label is sibling to the switch', async () => {
          render(SwitchRootUpstreamHost, { scenario: 'field-label-explicit' });

          const label = screen.getByTestId('label');
          const switchEl = screen.getByRole('switch');
          const input = document.querySelector('input[type="checkbox"]');

          expect(label.getAttribute('for')).not.toBe(null);

          expect(label.getAttribute('for')).toBe(input?.getAttribute('id'));
          expect(switchEl.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));

          expect(switchEl).toHaveAttribute('aria-checked', 'false');

          await fireEvent.click(label);
          expect(switchEl).toHaveAttribute('aria-checked', 'true');
        });

        it('when rendering a non-native button', () => {
          render(SwitchRootUpstreamHost, { scenario: 'field-label-non-native-button' });

          const label = screen.getByTestId('label');
          expect(label.getAttribute('for')).not.toBe(null);
          const input = document.querySelector('input[type="checkbox"]');
          expect(input?.getAttribute('id')).toBe(label.getAttribute('for'));
          const switchEl = screen.getByRole('switch');
          expect(switchEl.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));
        });

        it('when rendering a non-native label', async () => {
          render(SwitchRootUpstreamHost, { scenario: 'field-label-non-native-label' });

          const label = screen.getByTestId('label');
          const switchEl = screen.getByRole('switch');

          expect(label.getAttribute('for')).toBe(null);
          expect(label.getAttribute('id')).not.toBe(null);

          expect(switchEl.getAttribute('aria-labelledby')).toBe(label.getAttribute('id'));
          expect(switchEl).toHaveAttribute('aria-checked', 'false');

          // non-native labels cannot toggle a non-native-button switch
          await fireEvent.click(label);
          expect(switchEl).not.toHaveAttribute('aria-checked', 'true');
        });
      });
    });

    it('Field.Description', () => {
      render(SwitchRootUpstreamHost, { scenario: 'field-description' });

      const internalInput = screen.queryByRole<HTMLInputElement>('checkbox', { hidden: true });
      const description = screen.getByTestId('description');

      expect(internalInput).toHaveAttribute('aria-describedby', description.id);
      expect(screen.getByRole('switch')).toHaveAttribute(
        'aria-describedby',
        `external-description ${description.id}`,
      );
    });
  });

  it('can render a native button', async () => {
    const user = userEvent.setup();
    const { container } = render(SwitchRootUpstreamHost, { scenario: 'native-button' });

    const switchEl = screen.getByRole('switch');
    expect(switchEl).toHaveAttribute('aria-checked', 'false');
    expect(container.querySelector('button')).toBe(switchEl);

    await user.keyboard('[Tab]');
    expect(switchEl).toHaveFocus();

    await user.keyboard('[Enter]');
    expect(switchEl).toHaveAttribute('aria-checked', 'true');

    await user.keyboard('[Space]');
    expect(switchEl).toHaveAttribute('aria-checked', 'false');

    await user.click(switchEl);
    expect(switchEl).toHaveAttribute('aria-checked', 'true');
  });
});
