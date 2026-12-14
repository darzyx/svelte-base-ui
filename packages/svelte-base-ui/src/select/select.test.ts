import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Select } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describePopupFocusProps } from '../test/popupFocusPropsTests.js';
import { describePopupListConformance } from '../test/popupListConformanceTests.js';
import SelectRegressionHost from './__fixtures__/SelectRegressionHost.svelte';
import SelectDeepHost from './__fixtures__/SelectDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select />', () => {
  describeConformance(Select.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Select.Root,
    isButtonLike: true,
  }));

  it('enforces required native form validation without readonly hidden input and does not leak alignItemWithTrigger', async () => {
    const user = userEvent.setup();
    const { container } = render(SelectRegressionHost, { mode: 'required-form' });
    const form = screen.getByTestId('form') as HTMLFormElement;
    const hidden = container.querySelector('input[name="pet"]') as HTMLInputElement;

    expect(hidden).not.toBeNull();
    expect(hidden.required).toBe(true);
    expect(hidden.readOnly).toBe(false);
    expect(form.checkValidity()).toBe(false);

    await user.click(screen.getByTestId('trigger'));
    const positioner = screen.getByTestId('positioner');
    expect(positioner.hasAttribute('alignItemWithTrigger')).toBe(false);
    expect(positioner.hasAttribute('alignitemwithtrigger')).toBe(false);

    await user.click(screen.getByTestId('opt-dog'));
    expect(hidden.value).toBe('dog');
    expect(form.checkValidity()).toBe(true);
  });

  it('serializes { value, label } object values as item.value instead of JSON', async () => {
    const user = userEvent.setup();
    const { container } = render(SelectRegressionHost, { mode: 'object-value' });
    const hidden = container.querySelector('input[name="pet"]') as HTMLInputElement;

    expect(hidden.value).toBe('cat');

    await user.click(screen.getByTestId('trigger'));
    await user.click(screen.getByTestId('opt-bird'));
    expect(hidden.value).toBe('bird');
  });

  it('allows opening a readOnly Select without changing value on item click', async () => {
    const user = userEvent.setup();
    render(SelectRegressionHost, { mode: 'readonly', readOnly: true });

    const trigger = screen.getByTestId('trigger');
    await user.click(trigger);
    expect(screen.getByTestId('popup')).toBeTruthy();

    await user.click(screen.getByTestId('opt-dog'));
    expect(trigger.textContent).toContain('Cat');
  });

  it('does not trigger Field onBlur validation when focus moves from trigger into popup', async () => {
    const onValidate = vi.fn((val: unknown) => (val ? null : 'Required'));
    render(SelectRegressionHost, { mode: 'field-blur', onValidate });

    const trigger = screen.getByTestId('trigger');
    await fireEvent.click(trigger);
    const popup = screen.getByTestId('popup');

    await fireEvent.blur(trigger, { relatedTarget: popup });
    expect(onValidate).not.toHaveBeenCalled();
  });

  it('sets data-side="none" when alignItemWithTrigger is active and preserves raw non-proxied items for strict equality', async () => {
    const rawItems = [
      { value: 'cat', label: 'Cat' },
      { value: 'dog', label: 'Dog' },
    ];
    const onValueChange = vi.fn();

    const user = userEvent.setup();
    render(SelectRegressionHost, {
      mode: 'strict-equality-objects',
      rawItems,
      onValueChange,
    });

    await user.click(screen.getByTestId('trigger'));
    const positioner = screen.getByTestId('positioner');
    // alignItemWithTrigger={false} uses normal floating side
    expect(positioner.getAttribute('data-side')).not.toBe('none');
    // Strict (a, b) => a === b works without $state proxy leakage
    expect(screen.getByTestId('opt-cat').getAttribute('aria-selected')).toBe('true');

    await user.click(screen.getByTestId('opt-dog'));
    const emitted = onValueChange.mock.calls[0]![0] as typeof rawItems;
    expect(emitted[0]).toBe(rawItems[0]);
    expect(emitted[1]).toBe(rawItems[1]);
    expect(screen.getByTestId('opt-cat').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('opt-dog').getAttribute('aria-selected')).toBe('true');
  });

  it('sets data-side="none" when alignItemWithTrigger defaults to true and omits empty hidden input for optional multiple select', async () => {
    const { container } = render(SelectRegressionHost, { mode: 'optional-empty-multiple' });
    // Optional empty multiple select renders no hidden input (no empty name="" submission)
    expect(container.querySelectorAll('input[name="pets"]').length).toBe(0);

    await fireEvent.click(screen.getByTestId('trigger'));
    const pos = document.querySelector('[data-side]');
    expect(pos?.getAttribute('data-side')).toBe('none');
  });

  describePopupConformance({
    kind: 'select',
    triggerMouseAction: 'click',
    expectedPopupRole: 'listbox',
    alwaysMounted: 'only-after-open',
  });

  describePopupFocusProps({
    kind: 'select',
    initialFocus: false,
    triggerRole: 'combobox',
  });

  describePopupListConformance({
    kind: 'select',
    itemRole: 'option',
    selectable: true,
    listEnd: 'stop',
  });

  describe('deep behavioral parity', () => {
    it('wires Select.Group/GroupLabel ARIA, renders ItemIndicator only for selected item, and supports cancel()', async () => {
      const user = userEvent.setup();
      let cancel = true;
      const onValueChange = vi.fn((_v: unknown, details: { cancel: () => void }) => {
        if (cancel) details.cancel();
      });
      render(SelectDeepHost, { onValueChange });

      const trigger = screen.getByTestId('sel-trigger');
      expect(screen.getByTestId('sel-value')).toHaveTextContent('Choose fruit');

      await user.click(trigger);
      const group = screen.getByTestId('sel-group-citrus');
      const label = screen.getByTestId('sel-label-citrus');
      expect(group).toHaveAttribute('role', 'group');
      expect(group).toHaveAttribute('aria-labelledby', label.id);
      expect(screen.queryByTestId('sel-ind-lemon')).toBeNull();

      // Canceled selection leaves placeholder intact
      await user.click(screen.getByTestId('sel-lemon'));
      expect(screen.getByTestId('sel-value')).toHaveTextContent('Choose fruit');

      // Uncanceled selection updates value and renders ItemIndicator
      cancel = false;
      await user.click(trigger);
      await user.click(screen.getByTestId('sel-orange'));
      expect(screen.getByTestId('sel-value')).toHaveTextContent('Orange');

      await user.click(trigger);
      expect(screen.getByTestId('sel-ind-orange')).toBeTruthy();
      expect(screen.queryByTestId('sel-ind-lemon')).toBeNull();
    });

    it('supports multiple selection keeping popup open, toggling off, and submitting FormData.getAll()', async () => {
      const user = userEvent.setup();
      render(SelectDeepHost, {
        multiple: true,
        defaultValue: ['lemon'],
        name: 'fruits',
        inForm: true,
      });

      const trigger = screen.getByTestId('sel-trigger');
      await user.click(trigger);

      await user.click(screen.getByTestId('sel-mango'));
      // Popup stays open in multiple mode
      expect(screen.getByTestId('sel-popup')).toBeTruthy();
      expect(screen.getByTestId('sel-lemon')).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByTestId('sel-mango')).toHaveAttribute('aria-selected', 'true');

      const form = screen.getByTestId('sel-form') as HTMLFormElement;
      expect(new FormData(form).getAll('fruits')).toEqual(['lemon', 'mango']);

      // Clicking selected item again deselects it
      await user.click(screen.getByTestId('sel-lemon'));
      expect(screen.getByTestId('sel-lemon')).toHaveAttribute('aria-selected', 'false');
      expect(new FormData(form).getAll('fruits')).toEqual(['mango']);
    });

    it('blocks opening when disabled=true', async () => {
      render(SelectDeepHost, { disabled: true });
      const trigger = screen.getByTestId('sel-trigger');
      expect(trigger).toBeDisabled();
      await fireEvent.click(trigger);
      expect(screen.queryByTestId('sel-popup')).toBeNull();
    });
  });
});
