import { describe, expect, it, vi } from 'vitest';
import { flushSync, tick } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { RadioGroup, type RadioGroupChangeEventDetails } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import RadioGroupUpstreamHost from './__fixtures__/RadioGroupUpstreamHost.svelte';
import RadioGroupTabStopHost from './__fixtures__/RadioGroupTabStopHost.svelte';

describe('<RadioGroup />', () => {
  describeConformance(RadioGroup, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  describe('extra props', () => {
    it('can override the built-in attributes', () => {
      const { container } = render(RadioGroup, { role: 'switch' });
      expect(container.firstElementChild as HTMLElement).toHaveAttribute('role', 'switch');
    });
  });

  describe('prop: id', () => {
    it('is forwarded to the root element', () => {
      render(RadioGroup, { id: 'group-id' });
      expect(screen.getByRole('radiogroup')).toHaveAttribute('id', 'group-id');
    });
  });

  describe('prop: onValueChange', () => {
    it('should call onValueChange when an item is clicked', async () => {
      const handleChange = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'on-value-change-single',
        onValueChange: handleChange,
      });

      const item = screen.getByTestId('item');
      await fireEvent.click(item);

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0]![0]).toBe('a');
    });

    it('should report keyboard modifier event properties when calling onValueChange', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn(
        (_value: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails,
      );

      render(RadioGroupUpstreamHost, {
        scenario: 'on-value-change-single',
        onValueChange: handleChange,
      });

      const item = screen.getByTestId('item');

      await user.keyboard('{Shift>}');
      await user.click(item);
      await user.keyboard('{/Shift}');

      expect(handleChange.mock.calls.length).toBe(1);
      expect((handleChange.mock.results[0]?.value.event as MouseEvent).shiftKey).toBe(true);
    });

    it('should select an item with Space on keyup', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'on-value-change-single',
        onValueChange: handleChange,
      });

      const item = screen.getByTestId('item');
      item.focus();
      flushSync();

      await user.keyboard('[Space>]');
      expect(handleChange).not.toHaveBeenCalled();

      await user.keyboard('[/Space]');
      expect(handleChange).toHaveBeenCalledOnce();
      expect(handleChange).toHaveBeenLastCalledWith('a', expect.anything());
    });

    it('should not select an item with Enter', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'on-value-change-single',
        onValueChange: handleChange,
      });

      const item = screen.getByTestId('item');
      item.focus();
      flushSync();

      await user.keyboard('[Enter]');

      expect(handleChange).not.toHaveBeenCalled();
      expect(item).toHaveAttribute('aria-checked', 'false');
    });

    it('does not change state when canceled via a root click', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'cancel-in-field' });

      const group = screen.getByRole('radiogroup');
      const item = screen.getByTestId('item');
      const input = document.querySelector<HTMLInputElement>('input[type="radio"]');

      await user.click(item);

      expect(item).toHaveAttribute('aria-checked', 'false');
      expect(input?.checked).toBe(false);
      expect(group).not.toHaveAttribute('data-touched');
      expect(group).not.toHaveAttribute('data-dirty');
      expect(group).not.toHaveAttribute('data-filled');
    });

    it('does not change state when canceled via a hidden input click', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'cancel-in-field' });

      const group = screen.getByRole('radiogroup');
      const item = screen.getByTestId('item');
      const input = document.querySelector<HTMLInputElement>('input[type="radio"]');

      expect(input).not.toBe(null);
      if (!input) {
        return;
      }

      await user.click(input);

      expect(item).toHaveAttribute('aria-checked', 'false');
      expect(input.checked).toBe(false);
      expect(group).not.toHaveAttribute('data-touched');
      expect(group).not.toHaveAttribute('data-dirty');
      expect(group).not.toHaveAttribute('data-filled');
    });

    it('does not change state when canceled via arrow key navigation', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'cancel-arrow-in-field' });

      const group = screen.getByRole('radiogroup');
      const a = screen.getByTestId('a');
      const b = screen.getByTestId('b');
      const inputs = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

      a.focus();
      flushSync();

      await user.keyboard('{ArrowDown}');

      expect(b).toHaveFocus();
      expect(a).toHaveAttribute('aria-checked', 'false');
      expect(b).toHaveAttribute('aria-checked', 'false');
      expect(inputs[0]?.checked).toBe(false);
      expect(inputs[1]?.checked).toBe(false);
      expect(group).not.toHaveAttribute('data-touched');
      expect(group).not.toHaveAttribute('data-dirty');
      expect(group).not.toHaveAttribute('data-filled');
    });
  });

  describe('prop: disabled', () => {
    it('should have the `aria-disabled` attribute', () => {
      render(RadioGroupUpstreamHost, { scenario: 'disabled-true' });

      expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('radio')).toHaveAttribute('data-disabled');
      const input = document.querySelector('input[type="radio"]');
      expect(input).toHaveAttribute('disabled');
    });

    it('should not have the aria attribute when `disabled` is not set', () => {
      render(RadioGroup);
      expect(screen.getByRole('radiogroup')).not.toHaveAttribute('aria-disabled');
    });

    it('should not change its state when clicked', async () => {
      render(RadioGroupUpstreamHost, { scenario: 'disabled-click' });
      const item = screen.getByTestId('item');

      expect(item).toHaveAttribute('aria-checked', 'false');
      await fireEvent.click(item);
      expect(item).toHaveAttribute('aria-checked', 'false');
    });

    it('is not a tab stop when the whole group is disabled', async () => {
      const user = userEvent.setup();
      render(RadioGroupTabStopHost, { scenario: 'disabled-not-tab-stop' });

      expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '-1');

      await user.tab();
      expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('lets a tabindex prop override the disabled group tab index', () => {
      render(RadioGroupTabStopHost, { scenario: 'disabled-tabindex-override' });

      expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '0');
    });
  });

  describe('prop: readOnly', () => {
    it('should have the `aria-readonly` attribute', () => {
      render(RadioGroup, { readOnly: true });
      const group = screen.getByRole('radiogroup');
      expect(group).toHaveAttribute('aria-readonly', 'true');
    });

    it('should not have the aria attribute when `readOnly` is not set', () => {
      render(RadioGroup);
      const group = screen.getByRole('radiogroup');
      expect(group).not.toHaveAttribute('aria-readonly');
    });

    it('should not change its state when clicked', async () => {
      render(RadioGroupUpstreamHost, { scenario: 'readonly-click' });
      const item = screen.getByTestId('item');

      expect(item).toHaveAttribute('aria-checked', 'false');
      await fireEvent.click(item);
      expect(item).toHaveAttribute('aria-checked', 'false');
    });
  });

  it('should update its state if the underlying input is toggled', async () => {
    render(RadioGroupUpstreamHost, { scenario: 'underlying-input' });

    const group = screen.getByTestId('root');
    const item = screen.getByTestId('item');
    const input = group.querySelector<HTMLInputElement>('input')!;

    await fireEvent.click(input);
    expect(item).toHaveAttribute('aria-checked', 'true');
  });

  it('should place the style hooks on the root and subcomponents', () => {
    render(RadioGroupUpstreamHost, { scenario: 'style-hooks' });

    const root = screen.getByRole('radiogroup');
    const item = screen.getByTestId('item');
    const indicator = screen.getByTestId('indicator');

    expect(root).toHaveAttribute('data-disabled', '');
    expect(root).toHaveAttribute('data-readonly', '');
    expect(root).toHaveAttribute('data-required', '');

    expect(item).toHaveAttribute('data-checked', '');
    expect(item).toHaveAttribute('data-disabled', '');
    expect(item).toHaveAttribute('data-readonly', '');
    expect(item).toHaveAttribute('data-required', '');

    expect(indicator).toHaveAttribute('data-checked', '');
    expect(indicator).toHaveAttribute('data-disabled', '');
    expect(indicator).toHaveAttribute('data-readonly', '');
    expect(indicator).toHaveAttribute('data-required', '');
  });

  it('should set the name attribute on each radio input', () => {
    render(RadioGroupUpstreamHost, { scenario: 'name-on-input' });

    const radio = screen.getByTestId('radio');
    const input = radio.nextElementSibling as HTMLInputElement;

    expect(input).toHaveAttribute('name', 'radio-group');
    expect(input).toHaveAttribute('value', 'a');
  });

  it('points inputRef to the checked radio input when present', async () => {
    let groupInputRef: HTMLInputElement | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-checked',
      onInputRef: (el: HTMLInputElement | null) => {
        groupInputRef = el;
      },
    });

    const radioA = screen.getByTestId('radio-a');
    const radioB = screen.getByTestId('radio-b');
    const inputA = radioA.nextElementSibling as HTMLInputElement;
    const inputB = radioB.nextElementSibling as HTMLInputElement;

    expect(groupInputRef).toBe(inputA);

    await fireEvent.click(radioB);

    expect(groupInputRef).toBe(inputB);
  });

  it('allows reading inputRef in an effect', () => {
    let observedValue: string | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-effect',
      onEffectInputRefValue: (v: string | null) => {
        observedValue = v;
      },
    });

    expect(observedValue).toBe('a');
  });

  it('updates inputRef bindings when selecting, clearing, and unmounting', async () => {
    let currentRef: HTMLInputElement | null = null;
    const { unmount } = render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-lifecycle',
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });

    const inputA = screen.getByTestId('radio-a').nextElementSibling;
    const inputB = screen.getByTestId('radio-b').nextElementSibling;
    expect(currentRef).toBe(inputA);

    await fireEvent.click(screen.getByTestId('radio-b'));
    expect(currentRef).toBe(inputB);

    await fireEvent.click(screen.getByText('Clear'));
    expect(currentRef).toBe(inputA);

    unmount();
    expect(currentRef).toBe(null);
  });

  it('detaches inputRef when an initially disabled radio is enabled and then unmounted', async () => {
    let currentRef: HTMLInputElement | null = null;
    const { rerender } = render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-disabled-then-enabled',
      radioMounted: true,
      radioDisabled: true,
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });
    expect(currentRef).toBe(null);

    await rerender({
      scenario: 'input-ref-disabled-then-enabled',
      radioMounted: true,
      radioDisabled: false,
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });
    expect(currentRef).toHaveAttribute('value', 'a');

    await rerender({
      scenario: 'input-ref-disabled-then-enabled',
      radioMounted: false,
      radioDisabled: false,
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });
    expect(currentRef).toBe(null);
  });

  it('skips disabled radios when assigning inputRef', () => {
    let currentRef: HTMLInputElement | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-skip-disabled',
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });

    const inputB = (screen.getByTestId('radio-b').nextElementSibling ??
      null) as HTMLInputElement | null;
    expect(currentRef).toBe(inputB);
  });

  it('points inputRef to the first radio input when nativeButton wraps a button', () => {
    let currentRef: HTMLInputElement | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-native-button-wrapper',
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });

    const inputs = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(inputs.length).toBe(2);
    expect(currentRef).toBe(inputs[0]);
  });

  it('keeps inputRef pointing to the first radio when the value is cleared', async () => {
    let currentRef: HTMLInputElement | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-keep-first-on-clear',
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });

    const radioA = screen.getByTestId('radio-a');
    const inputA = radioA.nextElementSibling as HTMLInputElement;
    expect(currentRef).toBe(inputA);

    await fireEvent.click(screen.getByText('Clear'));
    expect(currentRef).toBe(inputA);
  });

  it('detaches inputRef when its current radio unmounts', async () => {
    let currentRef: HTMLInputElement | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-detach-first-unmount',
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });

    const inputA = screen.getByTestId('radio-a').nextElementSibling as HTMLInputElement;
    expect(currentRef).toBe(inputA);

    await fireEvent.click(screen.getByText('Remove first'));
    expect(currentRef).toBe(null);
  });

  it('detaches inputRef when a radio selected after mount unmounts', async () => {
    let currentRef: HTMLInputElement | null = null;
    render(RadioGroupUpstreamHost, {
      scenario: 'input-ref-detach-selected-unmount',
      onInputRef: (el: HTMLInputElement | null) => {
        currentRef = el;
      },
    });

    const inputA = screen.getByTestId('radio-a').nextElementSibling as HTMLInputElement;
    const inputB = screen.getByTestId('radio-b').nextElementSibling as HTMLInputElement;
    expect(currentRef).toBe(inputA);

    await fireEvent.click(screen.getByTestId('radio-b'));
    expect(currentRef).toBe(inputB);

    await fireEvent.click(screen.getByText('Remove second'));
    expect(currentRef).toBe(null);
  });

  it('should automatically select radio upon navigation', async () => {
    const user = userEvent.setup();
    render(RadioGroupUpstreamHost, { scenario: 'auto-select-on-nav' });

    const group = screen.getByRole('radiogroup');
    const a = screen.getByTestId('a');
    const b = screen.getByTestId('b');

    a.focus();
    flushSync();

    expect(group).not.toHaveAttribute('data-touched');
    expect(a).toHaveAttribute('aria-checked', 'false');

    await user.keyboard('{ArrowDown}');

    expect(a).toHaveAttribute('aria-checked', 'false');
    expect(b).toHaveFocus();
    expect(b).toHaveAttribute('aria-checked', 'true');
    expect(group).toHaveAttribute('data-touched', '');
  });

  describe('should manage arrow key navigation', () => {
    it.each(['metaKey', 'ctrlKey', 'altKey', 'single'] as const)(
      'does not select on refocus after an ignored arrow (%s)',
      async (scenario) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(RadioGroupUpstreamHost, {
          scenario: 'ignored-arrow-refocus',
          singleDisabled: scenario === 'single',
          onValueChange,
        });

        const radio = screen.getByRole('radio', { name: 'A' });
        radio.focus();
        flushSync();

        await fireEvent.keyDown(radio, {
          key: 'ArrowDown',
          ...(scenario === 'single' ? {} : { [scenario]: true }),
        });

        expect(radio).toHaveFocus();
        expect(radio).toHaveAttribute('aria-checked', 'false');

        await user.tab();
        expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();

        await user.tab({ shift: true });

        expect(radio).toHaveFocus();
        expect(radio).toHaveAttribute('aria-checked', 'false');
        expect(onValueChange).not.toHaveBeenCalled();
      },
    );

    describe('direction: ltr', () => {
      it('moves focus with arrow keys and Tab', async () => {
        const user = userEvent.setup();
        render(RadioGroupUpstreamHost, { scenario: 'arrow-nav-direction', direction: 'ltr' });

        const a = screen.getByTestId('a');
        const b = screen.getByTestId('b');
        const c = screen.getByTestId('c');
        const after = screen.getByTestId('after');

        a.focus();
        flushSync();
        expect(a).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(b).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(c).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(a).toHaveFocus();

        await user.keyboard('{ArrowUp}');
        expect(c).toHaveFocus();

        await user.keyboard('{ArrowUp}');
        expect(b).toHaveFocus();

        await user.keyboard('{ArrowUp}');
        expect(a).toHaveFocus();

        await user.keyboard('{ArrowLeft}');
        expect(c).toHaveFocus();

        await user.keyboard('{ArrowRight}');
        expect(a).toHaveFocus();

        await user.tab();
        expect(after).toHaveFocus();

        await user.tab({ shift: true });
        expect(a).toHaveFocus();

        await user.keyboard('{ArrowLeft}');
        expect(c).toHaveFocus();

        await user.tab({ shift: true });
        await user.tab();
        expect(c).toHaveFocus();
      });

      describe('modifier keys', () => {
        it('when Shift is pressed arrow keys move focus normally', async () => {
          const user = userEvent.setup();
          render(RadioGroupUpstreamHost, {
            scenario: 'arrow-nav-shift-direction',
            direction: 'ltr',
          });

          const a = screen.getByTestId('a');
          const b = screen.getByTestId('b');
          const c = screen.getByTestId('c');

          await user.keyboard('{Tab}');
          expect(a).toHaveFocus();

          await user.keyboard('{Shift>}{ArrowRight}');
          expect(b).toHaveFocus();

          await user.keyboard('{Shift>}{ArrowDown}');
          expect(c).toHaveFocus();
        });
      });
    });
  });

  describe('item removal', () => {
    it('moves the tab stop to the checked radio when the highlighted radio is removed', async () => {
      const user = userEvent.setup();
      const { rerender } = render(RadioGroupUpstreamHost, {
        scenario: 'item-removal-tabstop',
        showLast: true,
      });

      screen.getByTestId('b').focus();
      flushSync();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByTestId('c')).toHaveAttribute('tabindex', '0');

      await rerender({ scenario: 'item-removal-tabstop', showLast: false });
      await tick();

      expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '0');
    });
  });

  describe('style hooks', () => {
    it('should apply data-checked and data-unchecked to radio root and indicator', async () => {
      render(RadioGroupUpstreamHost, { scenario: 'style-hooks-toggle' });

      const a = screen.getByTestId('a');
      const b = screen.getByTestId('b');
      const indicatorA = screen.getByTestId('indicator-a');
      const indicatorB = screen.getByTestId('indicator-b');

      expect(a).toHaveAttribute('data-unchecked', '');
      expect(indicatorA).toHaveAttribute('data-unchecked', '');
      expect(b).toHaveAttribute('data-unchecked', '');
      expect(indicatorB).toHaveAttribute('data-unchecked', '');

      await fireEvent.click(a);
      expect(a).toHaveAttribute('data-checked', '');
      expect(indicatorA).toHaveAttribute('data-checked', '');
      expect(b).toHaveAttribute('data-unchecked', '');
      expect(indicatorB).toHaveAttribute('data-unchecked', '');

      await fireEvent.click(b);
      expect(a).toHaveAttribute('data-unchecked', '');
      expect(indicatorA).toHaveAttribute('data-unchecked', '');
      expect(b).toHaveAttribute('data-checked', '');
      expect(indicatorB).toHaveAttribute('data-checked', '');

      await fireEvent.click(a);
      expect(a).toHaveAttribute('data-checked', '');
      expect(indicatorA).toHaveAttribute('data-checked', '');
      expect(b).toHaveAttribute('data-unchecked', '');
      expect(indicatorB).toHaveAttribute('data-unchecked', '');
    });
  });

  it('does not forward `value` prop', () => {
    render(RadioGroupUpstreamHost, { scenario: 'no-forward-value' });
    expect(screen.getByTestId('radio-group')).not.toHaveAttribute('value');
  });

  it('sets tabIndex=0 to the correct element initially', async () => {
    render(RadioGroupUpstreamHost, { scenario: 'initial-tabindex' });
    await tick();

    expect(screen.getByTestId('radio-a')).not.toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('radio-b')).toHaveAttribute('tabindex', '0');
  });

  describe('with native <label>', () => {
    it('associates implicitly', async () => {
      const changeSpy = vi.fn((newValue: unknown) => newValue);
      render(RadioGroupUpstreamHost, {
        scenario: 'native-label-implicit',
        onValueChange: changeSpy,
      });

      const [label1, label2] = screen.getAllByTestId('label');

      await fireEvent.click(label1!);
      expect(changeSpy.mock.calls.length).toBe(1);
      expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');

      await fireEvent.click(label2!);
      expect(changeSpy.mock.calls.length).toBe(2);
      expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
    });

    it('associates explicitly', async () => {
      const changeSpy = vi.fn((newValue: unknown) => newValue);
      render(RadioGroupUpstreamHost, {
        scenario: 'native-label-explicit',
        onValueChange: changeSpy,
      });

      const [label1, label2] = screen.getAllByTestId('label');

      await fireEvent.click(label1!);
      expect(changeSpy.mock.calls.length).toBe(1);
      expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');

      await fireEvent.click(label2!);
      expect(changeSpy.mock.calls.length).toBe(2);
      expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
    });
  });

  describe('Field', () => {
    it('passes the `name` prop to the radio input', () => {
      render(RadioGroupUpstreamHost, { scenario: 'field-name' });

      const radio = screen.getByTestId('item');
      const input = radio.nextElementSibling as HTMLInputElement;
      expect(input).toHaveAttribute('name', 'test');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused group becomes disabled', async () => {
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-groups',
          firstMounted: true,
          firstDisabled: false,
        });

        screen.getByTestId('first-radio').focus();
        flushSync();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-groups',
          firstMounted: true,
          firstDisabled: true,
        });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused group unmounts', async () => {
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-groups',
          firstMounted: true,
          firstDisabled: false,
        });

        screen.getByTestId('first-radio').focus();
        flushSync();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-groups',
          firstMounted: false,
          firstDisabled: false,
        });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is kept when a previously focused radio unmounts after focus moves to a sibling', async () => {
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-move-then-unmount',
          firstMounted: true,
        });

        const first = screen.getByTestId('first-radio');
        const second = screen.getByTestId('second-radio');

        first.focus();
        flushSync();
        second.focus();
        flushSync();

        expect(second).toHaveFocus();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-move-then-unmount',
          firstMounted: false,
        });

        expect(second).toHaveFocus();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
      });

      it('is removed when the focused radio unmounts but its group remains', async () => {
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-radio-unmount',
          firstMounted: true,
        });

        screen.getByTestId('first-radio').focus();
        flushSync();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-radio-unmount',
          firstMounted: false,
        });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is not acquired when focus lands on a disabled radio', () => {
        render(RadioGroupUpstreamHost, { scenario: 'field-focused-disabled-radio' });

        screen.getByTestId('disabled-radio').focus();
        flushSync();

        expect(screen.getByTestId('disabled-radio')).toHaveFocus();
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is not reacquired when a radio disabled while focused is refocused', async () => {
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: false,
        });

        const first = screen.getByTestId('first-radio');
        first.focus();
        flushSync();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: true,
        });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');

        first.blur();
        flushSync();
        first.focus();
        flushSync();

        expect(first).toHaveFocus();
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is reacquired when a radio that kept focus while disabled is re-enabled', async () => {
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: false,
        });

        const first = screen.getByTestId('first-radio');
        first.focus();
        flushSync();

        await rerender({
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: true,
        });
        expect(first).toHaveFocus();
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');

        await rerender({
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: false,
        });
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
      });

      it('is not acquired when a radio inherits disabled from Field.Item', () => {
        render(RadioGroupUpstreamHost, { scenario: 'field-focused-field-item-disabled' });

        screen.getByTestId('disabled-radio').focus();
        flushSync();

        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
      });

      it('is reacquired when an arrow key moves focus from a disabled radio to an enabled sibling', async () => {
        const user = userEvent.setup();
        const { rerender } = render(RadioGroupUpstreamHost, {
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: false,
        });

        const first = screen.getByTestId('first-radio');
        const second = screen.getByTestId('second-radio');

        first.focus();
        flushSync();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

        await rerender({
          scenario: 'field-focused-disabled-while-focused',
          firstDisabled: true,
        });
        expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');

        await user.keyboard('{ArrowDown}');

        expect(second).toHaveFocus();
        expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
      });
    });

    describe('Field.Root', () => {
      it('should receive disabled prop from Field.Root', () => {
        render(RadioGroupUpstreamHost, { scenario: 'field-root-disabled' });

        const radioGroup = screen.getByRole('radiogroup');
        const radio = screen.getByTestId('radio');

        expect(radioGroup).toHaveAttribute('aria-disabled', 'true');
        expect(radioGroup).toHaveAttribute('data-disabled');
        expect(radio).toHaveAttribute('aria-disabled', 'true');
        expect(radio).toHaveAttribute('data-disabled');
      });

      it('should receive name prop from Field.Root', () => {
        render(RadioGroupUpstreamHost, { scenario: 'field-root-name' });

        const radio = screen.getByTestId('radio');
        const input = radio.nextElementSibling as HTMLInputElement;
        expect(input).toHaveAttribute('name', 'field-radio');
      });

      it('revalidates when the controlled value changes externally', async () => {
        const validateSpy = vi.fn((value: unknown) => ((value as string) === 'b' ? 'error' : null));
        render(RadioGroupUpstreamHost, {
          scenario: 'field-root-revalidate-external',
          validate: validateSpy,
        });

        const radioGroup = screen.getByRole('radiogroup');
        const toggle = screen.getByText('Select externally');

        expect(radioGroup).not.toHaveAttribute('aria-invalid');
        const initialCallCount = validateSpy.mock.calls.length;

        await fireEvent.click(toggle);

        expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
        expect(validateSpy.mock.lastCall?.[0]).toBe('b');
        expect(radioGroup).toHaveAttribute('aria-invalid', 'true');
      });
    });

    describe('Field.Label', () => {
      it('associates implicitly', async () => {
        const changeSpy = vi.fn((newValue: unknown) => newValue);
        render(RadioGroupUpstreamHost, {
          scenario: 'field-label-implicit',
          onValueChange: changeSpy,
        });

        const labels = screen.getAllByTestId('label');
        expect(labels.length).toBe(2);
        labels.forEach((label) => {
          expect(label).toHaveAttribute('for');
        });

        await fireEvent.click(screen.getByText('Apple'));
        expect(changeSpy.mock.calls.length).toBe(1);
        expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');
      });

      it('associates explicitly', async () => {
        const changeSpy = vi.fn((newValue: unknown) => newValue);
        render(RadioGroupUpstreamHost, {
          scenario: 'field-label-explicit',
          onValueChange: changeSpy,
        });

        const radios = screen.getAllByRole('radio');
        const labels = screen.getAllByTestId('label');
        const descriptions = screen.getAllByTestId('description');
        const inputs = document.querySelectorAll('input[type="radio"]');

        radios.forEach((radio, index) => {
          const label = labels[index]!;
          const description = descriptions[index]!;
          const input = inputs[index]!;

          expect(label.getAttribute('for')).not.toBe(null);
          expect(label.getAttribute('for')).toBe(input?.getAttribute('id'));
          expect(description.getAttribute('id')).not.toBe(null);
          expect(description.getAttribute('id')).toBe(radio.getAttribute('aria-describedby'));
        });

        await fireEvent.click(screen.getByText('Banana'));
        expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
      });
    });

    describe('Field.Description', () => {
      it('links the group and individual radios', () => {
        render(RadioGroupUpstreamHost, { scenario: 'field-description' });

        const groupDescription = screen.getByTestId('group-description');
        const groupDescriptionId = groupDescription.getAttribute('id');
        expect(groupDescriptionId).not.toBe(null);
        expect(screen.getByRole('radiogroup').getAttribute('aria-describedby')).toContain(
          groupDescriptionId,
        );
        expect(screen.getByRole('radio').getAttribute('aria-describedby')).toContain(
          groupDescriptionId,
        );
        expect(screen.getByRole('radio')).toHaveAttribute(
          'aria-describedby',
          `radio-description ${groupDescriptionId}`,
        );
        expect(screen.getByRole('radiogroup')).toHaveAttribute(
          'aria-describedby',
          `external-description ${groupDescriptionId}`,
        );
      });
    });

    describe('prop: validationMode', () => {
      it('onSubmit', async () => {
        const user = userEvent.setup();
        render(RadioGroupUpstreamHost, { scenario: 'field-validation-on-submit' });

        const radioGroup = screen.getByRole('radiogroup');
        const [radioA, radioB, radioC] = screen.getAllByTestId('item');
        expect(radioGroup).not.toHaveAttribute('aria-invalid');

        await user.click(radioA!);
        expect(radioA).toHaveAttribute('data-checked', '');
        expect(radioGroup).not.toHaveAttribute('aria-invalid');

        await user.click(radioC!);
        expect(radioC).toHaveAttribute('data-checked', '');
        expect(radioGroup).not.toHaveAttribute('aria-invalid');

        await user.click(screen.getByText('submit'));
        expect(radioGroup).toHaveAttribute('aria-invalid');

        await user.click(radioB!);
        expect(radioB).toHaveAttribute('data-checked', '');
        expect(radioGroup).not.toHaveAttribute('aria-invalid');
      });

      it('onBlur validates only when focus leaves the group', async () => {
        const validate = vi.fn((value: unknown) => (value === 'a' ? 'error' : null));
        render(RadioGroupUpstreamHost, { scenario: 'field-validation-on-blur', validate });

        const group = screen.getByRole('radiogroup');
        const radioA = screen.getByTestId('radio-a');
        const radioB = screen.getByTestId('radio-b');

        await fireEvent.focus(radioA);
        await fireEvent.blur(group, { relatedTarget: radioB });

        expect(validate).not.toHaveBeenCalled();

        await fireEvent.blur(group, { relatedTarget: screen.getByText('Outside') });

        expect(validate).toHaveBeenCalledTimes(1);
        expect(validate.mock.calls[0]![0]).toBe('a');
        expect(group).toHaveAttribute('aria-invalid', 'true');
      });
    });
  });

  describe('Fieldset', () => {
    it('keeps inputRef available after an ancestor fieldset is enabled', async () => {
      let currentRef: HTMLInputElement | null = null;
      render(RadioGroupUpstreamHost, {
        scenario: 'fieldset-input-ref-enable',
        onInputRef: (el: HTMLInputElement | null) => {
          currentRef = el;
        },
      });

      const input = screen.getByTestId('radio-a').nextElementSibling as HTMLInputElement;
      await fireEvent.click(screen.getByText('Enable'));

      expect(currentRef).toBe(input);
    });

    it('labels the radio group from the fieldset legend', () => {
      render(RadioGroupUpstreamHost, { scenario: 'fieldset-legend-label' });

      const legend = screen.getByText('Legend');
      const radioGroup = screen.getByRole('radiogroup');

      expect(radioGroup.getAttribute('aria-labelledby')).toBe(legend.getAttribute('id'));
    });

    it('updates label precedence without retaining replaced or unmounted IDs', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'fieldset-label-precedence' });

      const radioGroup = screen.getByRole('radiogroup');
      expect(radioGroup).toHaveAttribute('aria-labelledby', 'explicit-label');

      await user.click(screen.getByRole('button', { name: 'remove explicit' }));
      expect(radioGroup).toHaveAttribute('aria-labelledby', 'field-label-a');

      await user.click(screen.getByRole('button', { name: 'remove field label' }));
      expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-a');

      await user.click(screen.getByRole('button', { name: 'mount field replacement' }));
      expect(radioGroup).toHaveAttribute('aria-labelledby', 'field-label-b');

      await user.click(screen.getByRole('button', { name: 'remove field label' }));
      expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-a');

      await user.click(screen.getByRole('button', { name: 'remove legend' }));
      expect(radioGroup).not.toHaveAttribute('aria-labelledby');

      await user.click(screen.getByRole('button', { name: 'mount legend replacement' }));
      expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-b');

      await user.click(screen.getByRole('button', { name: 'remove legend' }));
      expect(radioGroup).not.toHaveAttribute('aria-labelledby');
    });
  });

  describe('Form', () => {
    it('triggers native HTML validation on submit', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'form-native-validation' });

      const submit = screen.getByText('Submit');
      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(submit);
      expect(screen.getByTestId('error')).toHaveTextContent('required');
    });

    it('submits null to onFormSubmit when no radio is selected', async () => {
      const handleSubmit = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'form-submit-null',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('Submit'));

      expect(handleSubmit.mock.calls.length).toBe(1);
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ test: null });
    });

    it('unblocks submission after every radio in the group unmounts', async () => {
      const user = userEvent.setup();
      const handleSubmit = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'form-unmount-all-required',
        onFormSubmit: handleSubmit,
      });

      await user.click(screen.getByText('Submit'));
      expect(handleSubmit).not.toHaveBeenCalled();

      await user.click(screen.getByText('Remove'));
      await user.click(screen.getByText('Submit'));

      expect(handleSubmit.mock.lastCall?.[0]).toEqual({ choice: null });
    });

    it('runs the custom validator after every radio in the group unmounts', async () => {
      const user = userEvent.setup();
      const handleSubmit = vi.fn();
      const validate = vi.fn(() => 'always invalid');
      render(RadioGroupUpstreamHost, {
        scenario: 'form-unmount-all-custom-validate',
        onFormSubmit: handleSubmit,
        validate,
      });

      await user.click(screen.getByText('Remove'));
      await user.click(screen.getByText('Submit'));

      expect(handleSubmit).not.toHaveBeenCalled();
      expect(screen.getByTestId('error')).toHaveTextContent('always invalid');
    });

    it('excludes a disabled selected radio from onFormSubmit to match native form data', async () => {
      const handleSubmit = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'form-exclude-disabled-selected',
        onFormSubmit: handleSubmit,
      });

      await fireEvent.click(screen.getByText('Disable'));

      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('test')).toBe(null);

      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ test: null });
    });

    it('includes a selected radio again when it is re-enabled before form submission', async () => {
      const handleSubmit = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'form-reenable-selected',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form') as HTMLFormElement;

      await fireEvent.click(screen.getByText('Toggle disabled'));
      expect(new FormData(form).get('test')).toBe(null);

      await fireEvent.click(screen.getByText('Toggle disabled'));
      expect(new FormData(form).get('test')).toBe('a');

      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ test: 'a' });
    });

    it('excludes an initially disabled selected radio from onFormSubmit to match native form data', async () => {
      const handleSubmit = vi.fn();
      render(RadioGroupUpstreamHost, {
        scenario: 'form-exclude-initially-disabled',
        onFormSubmit: handleSubmit,
      });

      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('test')).toBe(null);

      await fireEvent.click(screen.getByText('Submit'));
      expect(handleSubmit.mock.calls[0]![0]).toEqual({ test: null });
    });

    it('includes a group fully portaled outside the form element in onFormSubmit', async () => {
      const handleSubmit = vi.fn();
      const portalContainer = document.createElement('div');
      document.body.append(portalContainer);

      try {
        render(RadioGroupUpstreamHost, {
          scenario: 'form-portaled-group',
          portalTarget: portalContainer,
          onFormSubmit: handleSubmit,
        });

        await fireEvent.click(screen.getByText('Submit'));
        expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: 'a' });
      } finally {
        portalContainer.remove();
      }
    });

    it('clears required validation when a value is selected', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'form-clear-required-on-select' });

      expect(screen.queryByTestId('error')).toBe(null);

      const group = screen.getByTestId('group');
      const radioA = screen.getByTestId('item-a');
      const radioB = screen.getByTestId('item-b');

      await user.click(screen.getByText('Submit'));

      expect(screen.getByTestId('error')).toHaveTextContent('required');
      expect(group).toHaveAttribute('aria-invalid', 'true');
      expect(radioA).toHaveAttribute('aria-invalid', 'true');
      expect(radioB).toHaveAttribute('aria-invalid', 'true');

      await user.click(radioB);

      expect(screen.queryByTestId('error')).toBe(null);
      expect(group).not.toHaveAttribute('aria-invalid', 'true');
      expect(radioA).not.toHaveAttribute('aria-invalid', 'true');
      expect(radioB).not.toHaveAttribute('aria-invalid', 'true');
    });

    it('focuses the first enabled radio when all radios start disabled', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'form-focus-first-enabled' });

      await user.click(screen.getByText('Enable'));

      const radioA = screen.getByTestId('item-a');
      await user.click(screen.getByText('Submit'));

      expect(document.activeElement).toBe(radioA);
    });

    it('clears external errors on change', async () => {
      render(RadioGroupUpstreamHost, { scenario: 'form-clear-external-errors' });

      const itemA = screen.getByTestId('item-a');
      const radioGroup = screen.getByTestId('radio-group');

      expect(screen.queryByTestId('error')).toHaveTextContent('test');

      await fireEvent.click(itemA);

      expect(screen.queryByTestId('error')).toBe(null);
      expect(radioGroup).not.toHaveAttribute('aria-invalid', 'true');
    });

    it('appends the id attribute of the error to aria-describedby of individual radios', async () => {
      const user = userEvent.setup();
      render(RadioGroupUpstreamHost, { scenario: 'form-error-aria-describedby' });

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(screen.getByText('Submit'));

      const error = screen.getByTestId('error');
      const radio = screen.getByRole('radio');
      const description = screen.getByText('description');
      expect(radio.getAttribute('aria-describedby')).toContain(error.getAttribute('id'));
      expect(radio.getAttribute('aria-describedby')).toContain(description.getAttribute('id'));
    });
  });

  describe('prop: value tab stop sync', () => {
    it('moves the tab stop to the checked radio when the value changes from outside the group', async () => {
      const user = userEvent.setup();
      const { rerender } = render(RadioGroupTabStopHost, {
        scenario: 'controlled-value',
        value: 'a',
      });
      await Promise.resolve();
      const [a, b] = screen.getAllByRole('radio');
      expect(a!.tabIndex).toBe(0);

      await rerender({ scenario: 'controlled-value', value: 'b' });
      await user.tab();
      expect(b).toHaveFocus();
    });

    it.each([
      { name: 'first', from: ['a', 'c'], to: ['b', 'c'] },
      { name: 'last', from: ['c', 'a'], to: ['c', 'b'] },
    ])(
      'moves the tab stop to a newly mounted checked radio that replaces the $name radio',
      async ({ from, to }) => {
        const user = userEvent.setup();
        const { rerender } = render(RadioGroupTabStopHost, {
          scenario: 'dynamic-options',
          options: from,
          value: 'a',
        });
        await Promise.resolve();
        expect(screen.getByTestId('a').tabIndex).toBe(0);

        await rerender({ scenario: 'dynamic-options', options: to, value: 'b' });
        await Promise.resolve();
        await user.tab();
        expect(screen.getByTestId('b')).toHaveFocus();
      },
    );

    it('keeps the tab stop on the focused radio when the value changes', async () => {
      const user = userEvent.setup();
      const { rerender } = render(RadioGroupTabStopHost, {
        scenario: 'controlled-value',
        value: 'b',
      });
      await Promise.resolve();
      const [a, b] = screen.getAllByRole('radio');
      await user.tab();
      expect(b).toHaveFocus();

      await rerender({ scenario: 'controlled-value', value: 'a' });
      expect(a).toBeChecked();
      expect(b!.tabIndex).toBe(0);
    });
  });
});
