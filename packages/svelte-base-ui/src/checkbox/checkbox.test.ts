import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Checkbox } from './index.js';
import { CheckboxGroup } from '../checkbox-group/index.js';
import { describeConformance } from '../test/describeConformance.js';
import CheckboxTestHost from './__fixtures__/CheckboxTestHost.svelte';

describe('<Checkbox /> & <CheckboxGroup />', () => {
  describeConformance(Checkbox.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    renderTag: 'span',
    isButtonLike: true,
  }));

  describeConformance(Checkbox.Indicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: Checkbox.Root,
    wrapperProps: { defaultChecked: true },
    renderTag: 'span',
  }));

  describeConformance(CheckboxGroup, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  it('toggles checked state, indicator mount, and hidden input', async () => {
    const { container, getByRole, queryByTestId } = render(CheckboxTestHost, { mode: 'single' });
    const cb = getByRole('checkbox');
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    expect(cb).toHaveAttribute('aria-checked', 'false');
    expect(cb).toHaveAttribute('data-unchecked', '');
    expect(queryByTestId('indicator')).toBeNull();
    expect(input.checked).toBe(false);

    await fireEvent.click(cb);
    expect(cb).toHaveAttribute('aria-checked', 'true');
    expect(cb).toHaveAttribute('data-checked', '');
    expect(queryByTestId('indicator')).not.toBeNull();
    expect(input.checked).toBe(true);
  });

  it('supports indeterminate state and keeps hidden input indeterminate property synced', () => {
    const { container, getByRole, getByTestId } = render(CheckboxTestHost, {
      mode: 'single',
      indeterminate: true,
    });
    const cb = getByRole('checkbox');
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    expect(cb).toHaveAttribute('aria-checked', 'mixed');
    expect(cb).toHaveAttribute('data-indeterminate', '');
    expect(cb).not.toHaveAttribute('data-checked');
    expect(cb).not.toHaveAttribute('data-unchecked');
    expect(input.indeterminate).toBe(true);
    expect(getByTestId('indicator')).toBeInTheDocument();
  });

  it('syncs hidden input when locked by function binding or canceled via eventDetails.cancel()', async () => {
    const { container, getByRole, unmount } = render(CheckboxTestHost, { mode: 'locked' });
    const cb = getByRole('checkbox');
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    await fireEvent.click(cb);
    expect(cb).toHaveAttribute('aria-checked', 'false');
    expect(input.checked).toBe(false);
    unmount();

    const r2 = render(CheckboxTestHost, {
      mode: 'single',
      onCheckedChange: (_next: boolean, details: { cancel: () => void }) => details.cancel(),
    });
    const cb2 = r2.getByRole('checkbox');
    const input2 = r2.container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    await fireEvent.click(cb2);
    expect(cb2).toHaveAttribute('aria-checked', 'false');
    expect(input2.checked).toBe(false);
  });

  it('submits owning form on Enter without toggling the checkbox', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    const { getByTestId } = render(CheckboxTestHost, {
      mode: 'form-enter',
      onFormSubmit,
    });
    const cb = getByTestId('cb-enter');
    cb.focus();

    await user.keyboard('[Enter]');
    await Promise.resolve();

    expect(cb).toHaveAttribute('aria-checked', 'false');
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it('manages group value and inherits Field.Item disabled state', async () => {
    const onValueChange = vi.fn();
    const { getByTestId } = render(CheckboxTestHost, {
      mode: 'group',
      defaultGroupValue: ['a'],
      onValueChange,
    });

    const a = getByTestId('cb-a');
    const b = getByTestId('cb-b');
    const c = getByTestId('cb-c');

    expect(a).toHaveAttribute('aria-checked', 'true');
    expect(b).toHaveAttribute('data-disabled', '');
    expect(c).toHaveAttribute('aria-checked', 'false');

    await fireEvent.click(b);
    expect(onValueChange).not.toHaveBeenCalled();

    await fireEvent.click(c);
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'c'], expect.any(Object));
    expect(c).toHaveAttribute('aria-checked', 'true');
  });

  it('cycles parent checkbox mixed -> all -> none -> mixed while preserving disabled children and setting aria-controls', async () => {
    const { getByTestId } = render(CheckboxTestHost, {
      mode: 'parent',
      defaultGroupValue: ['a', 'b'],
    });

    const parent = getByTestId('parent-cb');
    const a = getByTestId('cb-a');
    const b = getByTestId('cb-b');
    const c = getByTestId('cb-c');

    expect(parent).toHaveAttribute('data-parent', '');
    expect(parent).toHaveAttribute('aria-checked', 'mixed');
    expect(parent).toHaveAttribute('aria-controls');

    // Mixed -> all (a, b, c)
    await fireEvent.click(parent);
    expect(parent).toHaveAttribute('aria-checked', 'true');
    expect(a).toHaveAttribute('aria-checked', 'true');
    expect(b).toHaveAttribute('aria-checked', 'true');
    expect(c).toHaveAttribute('aria-checked', 'true');

    // All -> none (disabled checked 'b' preserved!)
    await fireEvent.click(parent);
    expect(a).toHaveAttribute('aria-checked', 'false');
    expect(b).toHaveAttribute('aria-checked', 'true');
    expect(c).toHaveAttribute('aria-checked', 'false');
    expect(parent).toHaveAttribute('aria-checked', 'mixed');
  });
});
