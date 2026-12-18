import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Radio } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import RadioRootUpstreamHost from './__fixtures__/RadioRootUpstreamHost.svelte';

describe('<Radio.Root />', () => {
  describeConformance(Radio.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    componentProps: { value: '' },
    renderTag: 'span',
    isButtonLike: true,
  }));

  it('sets checked and unchecked data attributes', () => {
    render(RadioRootUpstreamHost, { scenario: 'checked-unchecked-attrs' });

    expect(screen.getByTestId('checked')).toHaveAttribute('data-checked');
    expect(screen.getByTestId('checked')).not.toHaveAttribute('data-unchecked');
    expect(screen.getByTestId('unchecked')).toHaveAttribute('data-unchecked');
    expect(screen.getByTestId('unchecked')).not.toHaveAttribute('data-checked');
  });

  it('does not forward `value` prop', () => {
    render(RadioRootUpstreamHost, { scenario: 'does-not-forward-value' });
    expect(screen.getByTestId('radio-root')).not.toHaveAttribute('value');
  });

  it('allows `null` value', async () => {
    render(RadioRootUpstreamHost, { scenario: 'null-value' });

    const radioNull = screen.getByTestId('radio-null');
    const radioA = screen.getByTestId('radio-a');
    await fireEvent.click(radioNull);
    expect(radioNull).toHaveAttribute('aria-checked', 'true');
    await fireEvent.click(radioA);
    expect(radioNull).toHaveAttribute('aria-checked', 'false');
  });

  it('associates `id` with the native button when `nativeButton=true`', async () => {
    render(RadioRootUpstreamHost, { scenario: 'native-button-label' });

    const radioA = screen.getByTestId('a');
    expect(radioA).toHaveAttribute('id', 'myRadio');

    const hiddenInput = radioA.nextElementSibling as HTMLInputElement | null;
    expect(hiddenInput?.tagName).toBe('INPUT');
    expect(hiddenInput).not.toHaveAttribute('id', 'myRadio');

    expect(radioA).toHaveAttribute('aria-checked', 'false');
    await fireEvent.click(screen.getByTestId('label'));
    expect(radioA).toHaveAttribute('aria-checked', 'true');
  });

  it('sets `aria-labelledby` from a sibling label associated with the hidden input', () => {
    render(RadioRootUpstreamHost, { scenario: 'sibling-label' });

    const label = screen.getByText('Label');
    expect(label.id).not.toBe('');
    expect(screen.getByRole('radio')).toHaveAttribute('aria-labelledby', label.id);
  });

  // Blocked by shared primitive bug: src/internals/labelable-provider/createAriaLabelledBy.svelte.ts:54
  // uses $effect.pre instead of $effect, so it reads labelSource.id before Svelte patches <input id>.
  it('updates fallback `aria-labelledby` when the hidden input id changes', async () => {
    render(RadioRootUpstreamHost, { scenario: 'dynamic-id-labels' });

    const radio = screen.getByRole('radio');
    const labelA = screen.getByText('Label A');

    expect(labelA.id).not.toBe('');
    expect(radio).toHaveAttribute('aria-labelledby', labelA.id);

    await fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

    const labelB = screen.getByText('Label B');

    await waitFor(
      () => {
        expect(radio).toHaveAttribute('aria-labelledby', labelB.id);
      },
      { timeout: 50 },
    );
    expect(labelB.id).not.toBe('');
    expect(labelB.id).not.toBe(labelA.id);
  });

  it('prefers `aria-label` over an associated label', () => {
    render(RadioRootUpstreamHost, { scenario: 'prefer-aria-label' });

    const radio = screen.getByRole('radio');
    expect(radio).not.toHaveAttribute('aria-labelledby');
    expect(radio).toHaveAccessibleName('Apple');
  });

  describe('prop: onclick', () => {
    it.each([false, true])(
      'propagates a single click event to ancestors per user click (nativeButton=%s)',
      async (nativeButton) => {
        const handleParentClick = vi.fn();
        render(RadioRootUpstreamHost, {
          scenario: 'parent-click',
          nativeButton,
          onParentClick: handleParentClick,
        });

        await fireEvent.click(screen.getByTestId('radio'));

        expect(handleParentClick).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('radio')).toHaveAttribute('aria-checked', 'true');
      },
    );

    it.each([false, true])(
      'does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)',
      async (nativeButton) => {
        const handleParentClick = vi.fn();
        render(RadioRootUpstreamHost, {
          scenario: 'parent-click',
          nativeButton,
          onParentClick: handleParentClick,
          onclick: (event: MouseEvent) => event.stopPropagation(),
        });

        await fireEvent.click(screen.getByTestId('radio'));

        expect(handleParentClick).toHaveBeenCalledTimes(0);
        expect(screen.getByTestId('radio')).toHaveAttribute('aria-checked', 'true');
      },
    );

    it('does not propagate a click to ancestors when selecting with arrow keys', async () => {
      const user = userEvent.setup();
      const handleParentClick = vi.fn();
      render(RadioRootUpstreamHost, {
        scenario: 'arrow-no-parent-click',
        onParentClick: handleParentClick,
      });

      await user.click(screen.getByTestId('radio-a'));
      handleParentClick.mockClear();

      await user.keyboard('{ArrowDown}');

      expect(screen.getByTestId('radio-b')).toHaveAttribute('aria-checked', 'true');
      expect(handleParentClick).toHaveBeenCalledTimes(0);
    });
  });

  describe('prop: disabled', () => {
    it('uses aria-disabled instead of HTML disabled', () => {
      render(RadioRootUpstreamHost, { scenario: 'disabled-aria' });

      const radio = screen.getByTestId('radio');
      expect(radio).not.toHaveAttribute('disabled');
      expect(radio).toHaveAttribute('aria-disabled', 'true');
    });

    it('does not acquire the field focused state when focused programmatically', () => {
      render(RadioRootUpstreamHost, { scenario: 'disabled-field-focus' });

      const radio = screen.getByTestId('radio');
      radio.focus();
      flushSync();

      expect(radio).toHaveFocus();
      expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
    });

    it('tabs to the first enabled radio when the checked native button is disabled', async () => {
      const user = userEvent.setup();
      render(RadioRootUpstreamHost, { scenario: 'disabled-checked-native-button' });

      const [a, b, c] = screen.getAllByRole('radio');
      await Promise.resolve();
      expect([a!.tabIndex, b!.tabIndex, c!.tabIndex]).toEqual([-1, -1, 0]);
      await user.tab();
      expect(c).toHaveFocus();
      expect(b).toBeChecked();
    });

    it('moves the tab stop as radios become available or unavailable', async () => {
      const { rerender } = render(RadioRootUpstreamHost, {
        scenario: 'dynamic-disabled-tab-stop',
        enabled: [],
      });
      await Promise.resolve();
      const [a, b] = screen.getAllByRole('radio');
      expect([a!.tabIndex, b!.tabIndex]).toEqual([-1, 0]);

      await rerender({ scenario: 'dynamic-disabled-tab-stop', enabled: ['a'] });
      expect([a!.tabIndex, b!.tabIndex]).toEqual([0, -1]);

      await rerender({ scenario: 'dynamic-disabled-tab-stop', enabled: ['a', 'b'] });
      expect([a!.tabIndex, b!.tabIndex]).toEqual([-1, 0]);

      await rerender({ scenario: 'dynamic-disabled-tab-stop', enabled: ['a'] });
      expect([a!.tabIndex, b!.tabIndex]).toEqual([0, -1]);
    });
  });

  describe('prop: readOnly', () => {
    it('acquires the field focused state on focus', () => {
      render(RadioRootUpstreamHost, { scenario: 'readonly-field-focus' });

      screen.getByTestId('radio').focus();
      flushSync();

      expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
    });
  });
});
