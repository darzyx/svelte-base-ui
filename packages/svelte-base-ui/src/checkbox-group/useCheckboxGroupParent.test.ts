import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import type { CheckboxRootChangeEventDetails } from '../checkbox/index.js';
import type { CheckboxGroupChangeEventDetails } from './types.js';
import UseCheckboxGroupParentHost from './__fixtures__/UseCheckboxGroupParentHost.svelte';
import UseCheckboxGroupParentV110Host from './__fixtures__/UseCheckboxGroupParentV110Host.svelte';

describe('useCheckboxGroupParent', () => {
  const allValues = ['a', 'b', 'c'];

  it('should control child checkboxes', async () => {
    const parentCheckedChange = vi.fn();
    const childCheckedChange = vi.fn();
    render(UseCheckboxGroupParentHost, {
      scenario: 'control-children',
      onParentCheckedChange: parentCheckedChange,
      onChildCheckedChange: childCheckedChange,
    });

    const checkboxes = screen
      .getAllByRole('checkbox')
      .filter((v) => v.getAttribute('data-parent') == null);
    const parent = screen.getByTestId('parent');

    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });

    await fireEvent.click(parent);
    expect(parent).toHaveAttribute('aria-checked', 'true');

    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    expect(parentCheckedChange.mock.calls.length).toBe(1);
    expect(childCheckedChange.mock.calls.length).toBe(0);

    await fireEvent.click(parent);
    expect(parent).toHaveAttribute('aria-checked', 'false');

    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });

    expect(parentCheckedChange.mock.calls.length).toBe(2);
    expect(childCheckedChange.mock.calls.length).toBe(0);
  });

  it('parent should be marked as mixed if some children are checked', async () => {
    const childCheckedChange = vi.fn();
    render(UseCheckboxGroupParentHost, {
      scenario: 'mixed-some-checked',
      onChildCheckedChange: childCheckedChange,
    });

    const checkboxes = screen
      .getAllByRole('checkbox')
      .filter((v) => v.getAttribute('data-parent') == null);

    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });
    await fireEvent.click(checkboxes[0]!);
    expect(childCheckedChange.mock.calls.length).toBe(1);

    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'mixed');
  });

  it('updates uncontrolled parent-enabled groups from child clicks without duplicate callbacks', async () => {
    const handleValueChange = vi.fn();

    render(UseCheckboxGroupParentHost, {
      scenario: 'uncontrolled-no-dup',
      onValueChange: handleValueChange,
    });

    const parent = screen.getByTestId('parent');
    const checkboxA = screen.getByTestId('checkboxA');
    const checkboxB = screen.getByTestId('checkboxB');
    const checkboxC = screen.getByTestId('checkboxC');

    await fireEvent.click(checkboxA);

    expect(handleValueChange.mock.calls.length).toBe(1);
    expect(handleValueChange.mock.calls[0]![0]).toEqual(['a']);
    expect(parent).toHaveAttribute('aria-checked', 'mixed');
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    expect(checkboxB).toHaveAttribute('aria-checked', 'false');

    await fireEvent.click(parent);

    expect(handleValueChange.mock.calls.length).toBe(2);
    expect(handleValueChange.mock.calls[1]![0]).toEqual(['a', 'b', 'c']);
    expect(parent).toHaveAttribute('aria-checked', 'true');
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    expect(checkboxB).toHaveAttribute('aria-checked', 'true');
    expect(checkboxC).toHaveAttribute('aria-checked', 'true');

    await fireEvent.click(parent);

    expect(handleValueChange.mock.calls.length).toBe(3);
    expect(handleValueChange.mock.calls[2]![0]).toEqual([]);
    expect(parent).toHaveAttribute('aria-checked', 'false');
    expect(checkboxA).toHaveAttribute('aria-checked', 'false');
    expect(checkboxB).toHaveAttribute('aria-checked', 'false');
    expect(checkboxC).toHaveAttribute('aria-checked', 'false');
  });

  it('should correctly initialize the values array', () => {
    render(UseCheckboxGroupParentHost, { scenario: 'initial-values' });

    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getByTestId('checkboxA')).toHaveAttribute('aria-checked', 'true');
  });

  it('should update the values array when a child checkbox is clicked', async () => {
    render(UseCheckboxGroupParentHost, { scenario: 'update-on-child-click' });

    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'mixed');

    const checkboxes = screen
      .getAllByRole('checkbox')
      .filter((v) => v.getAttribute('data-parent') == null);

    const checkboxA = screen.getByTestId('checkboxA');
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');

    for (const checkbox of checkboxes) {
      if (checkbox !== checkboxA) {
        await fireEvent.click(checkbox);
      }
    }

    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'true');
  });

  it('should apply space-separated aria-controls attribute with child names', () => {
    render(UseCheckboxGroupParentHost, { scenario: 'aria-controls-list' });

    expect(screen.getByTestId('parent')).toHaveAttribute(
      'aria-controls',
      allValues.map((v) => screen.getByTestId(v).id).join(' '),
    );
  });

  it('keeps a custom child id in aria-controls', () => {
    render(UseCheckboxGroupParentHost, { scenario: 'custom-child-id' });

    expect(screen.getByTestId('a')).toHaveAttribute('id', 'custom');
    expect(screen.getByTestId('parent')).toHaveAttribute('aria-controls', 'custom');
  });

  it.each([false, true])(
    'keeps a rendered child id in aria-controls (nativeButton=%s)',
    (nativeButton) => {
      render(UseCheckboxGroupParentHost, { scenario: 'rendered-child-id', nativeButton });

      expect(screen.getByTestId('parent')).toHaveAttribute('aria-controls', 'rendered');
    },
  );

  it('references the exposed child rather than its custom-id input without nativeButton', () => {
    render(UseCheckboxGroupParentHost, { scenario: 'exposed-child-id-not-input' });

    expect(document.querySelector('input[type="checkbox"][id="custom"]')).not.toBe(null);
    expect(screen.getByTestId('a').id).not.toBe('custom');
    expect(screen.getByTestId('parent')).toHaveAttribute(
      'aria-controls',
      screen.getByTestId('a').id,
    );
  });

  it('does not read aria-controls ids off Object.prototype', () => {
    render(UseCheckboxGroupParentHost, { scenario: 'no-object-prototype-read' });

    expect(screen.getByTestId('parent')).toHaveAttribute(
      'aria-controls',
      screen.getByTestId('a').id,
    );
  });

  it('drops an unmounted child from aria-controls', async () => {
    const { rerender } = render(UseCheckboxGroupParentHost, {
      scenario: 'drop-unmounted-child',
      showB: true,
    });
    await rerender({ scenario: 'drop-unmounted-child', showB: false });

    expect(screen.getByTestId('parent')).toHaveAttribute(
      'aria-controls',
      screen.getByTestId('a').id,
    );
  });

  it('keeps both ids for checkboxes sharing a value and retains the survivor', async () => {
    const { rerender } = render(UseCheckboxGroupParentHost, {
      scenario: 'shared-value-ids',
      showSecondB: true,
    });

    expect(screen.getByTestId('parent')).toHaveAttribute(
      'aria-controls',
      `${screen.getByTestId('a').id} ${screen.getByTestId('b').id} ${screen.getByTestId('second-b').id}`,
    );

    await rerender({ scenario: 'shared-value-ids', showSecondB: false });

    expect(screen.getByTestId('parent')).toHaveAttribute(
      'aria-controls',
      `${screen.getByTestId('a').id} ${screen.getByTestId('b').id}`,
    );
  });

  it('does not select a child without an identifying value', async () => {
    render(UseCheckboxGroupParentHost, { scenario: 'no-value-child' });

    const parent = screen.getByTestId('parent');
    const noValue = screen.getByTestId('no-value');
    const checkboxA = screen.getByTestId('checkbox-a');

    await fireEvent.click(parent);

    expect(parent).toHaveAttribute('aria-checked', 'true');
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    expect(noValue).toHaveAttribute('aria-checked', 'false');
    expect(noValue.nextElementSibling).toHaveAttribute('id', 'standalone');
  });

  it('preserves initial state if mixed when parent is clicked', async () => {
    render(UseCheckboxGroupParentHost, { scenario: 'preserve-mixed-initial' });

    const checkboxes = screen
      .getAllByRole('checkbox')
      .filter((v) => v.getAttribute('data-parent') == null);
    const checkboxA = screen.getByTestId('checkboxA');
    const parent = screen.getByTestId('parent');

    await fireEvent.click(checkboxA);

    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'mixed');

    await fireEvent.click(parent);

    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });

    await fireEvent.click(parent);

    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', 'false');
    });

    await fireEvent.click(parent);

    expect(parent).toHaveAttribute('aria-checked', 'mixed');
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    checkboxes.forEach((checkbox) => {
      expect(checkbox).toHaveAttribute('aria-checked', checkbox === checkboxA ? 'true' : 'false');
    });
  });

  it('lets a parent checkbox cancel a parent-enabled group change', async () => {
    const handleValueChange = vi.fn();
    const handleParentChange = vi.fn(
      (_checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => {
        eventDetails.cancel();
      },
    );

    render(UseCheckboxGroupParentHost, {
      scenario: 'cancel-parent',
      onValueChange: handleValueChange,
      onParentCheckedChange: handleParentChange,
    });

    await fireEvent.click(screen.getByTestId('parent'));

    expect(handleParentChange.mock.calls.length).toBe(1);
    expect(handleValueChange.mock.calls.length).toBe(0);
    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('checkboxA')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('checkboxB')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('checkboxC')).toHaveAttribute('aria-checked', 'false');
  });

  it('lets a child checkbox cancel a parent-enabled group change', async () => {
    const handleValueChange = vi.fn();
    const handleChildChange = vi.fn(
      (_checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => {
        eventDetails.cancel();
      },
    );

    render(UseCheckboxGroupParentHost, {
      scenario: 'cancel-child',
      onValueChange: handleValueChange,
      onChildCheckedChange: handleChildChange,
    });

    await fireEvent.click(screen.getByTestId('checkboxA'));

    expect(handleChildChange.mock.calls.length).toBe(1);
    expect(handleValueChange.mock.calls.length).toBe(0);
    expect(screen.getByTestId('parent')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('checkboxA')).toHaveAttribute('aria-checked', 'false');
  });

  it('does not advance the parent toggle cycle when the group cancels a parent change', async () => {
    const handleValueChange = vi.fn(
      (_value: string[], eventDetails: CheckboxGroupChangeEventDetails) => {
        eventDetails.cancel();
      },
    );

    render(UseCheckboxGroupParentHost, {
      scenario: 'cancel-group-parent-cycle',
      onValueChange: handleValueChange,
    });

    const parent = screen.getByTestId('parent');

    await fireEvent.click(parent);
    await fireEvent.click(parent);

    expect(handleValueChange).toHaveBeenCalledTimes(2);
    expect(handleValueChange.mock.calls[0]![0]).toEqual(allValues);
    expect(handleValueChange.mock.calls[1]![0]).toEqual(allValues);
  });

  it('does not pollute the parent snapshot when the group cancels a child change', async () => {
    const handleValueChange = vi.fn(
      (_value: string[], eventDetails: CheckboxGroupChangeEventDetails) => {
        eventDetails.cancel();
      },
    );

    render(UseCheckboxGroupParentHost, {
      scenario: 'cancel-group-child-snapshot',
      onValueChange: handleValueChange,
    });

    await fireEvent.click(screen.getByTestId('checkboxA'));
    await fireEvent.click(screen.getByTestId('parent'));

    expect(handleValueChange).toHaveBeenCalledTimes(2);
    expect(handleValueChange.mock.calls[0]![0]).toEqual(['b', 'c']);
    expect(handleValueChange.mock.calls[1]![0]).toEqual([]);
  });

  it('handles unchecked disabled checkboxes', async () => {
    render(UseCheckboxGroupParentHost, { scenario: 'disabled-unchecked' });

    const parent = screen.getByTestId('parent');
    await fireEvent.click(parent);

    expect(parent).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getByTestId('checkboxA')).toHaveAttribute('aria-checked', 'false');
  });

  it('handles checked disabled checkboxes', async () => {
    render(UseCheckboxGroupParentHost, { scenario: 'disabled-checked' });

    const checkboxA = screen.getByTestId('checkboxA');
    const checkboxB = screen.getByTestId('checkboxB');
    const parent = screen.getByTestId('parent');

    await fireEvent.click(parent);
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    expect(checkboxB).toHaveAttribute('aria-checked', 'true');

    await fireEvent.click(parent);
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    expect(checkboxB).toHaveAttribute('aria-checked', 'false');

    // Only the disabled checkbox is checked, which is as unchecked as the group gets.
    await fireEvent.click(parent);
    expect(checkboxA).toHaveAttribute('aria-checked', 'true');
    expect(checkboxB).toHaveAttribute('aria-checked', 'true');
  });

  function getCheckedValues(values = allValues) {
    return values.filter(
      (value) => screen.getByTestId(value).getAttribute('aria-checked') === 'true',
    );
  }

  it('returns to the mixed value in its original order', async () => {
    const onValueChange = vi.fn();
    render(UseCheckboxGroupParentV110Host, {
      scenario: 'mixed-original-order',
      onValueChange,
    });

    const parent = screen.getByTestId('parent');

    await fireEvent.click(parent);
    expect(onValueChange.mock.lastCall?.[0]).toEqual(allValues);

    await fireEvent.click(parent);
    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);

    await fireEvent.click(parent);
    expect(onValueChange.mock.lastCall?.[0]).toEqual(['c', 'a']);
  });

  describe('child disabled after the parent was clicked', () => {
    it('keeps it checked when it was disabled after checking all', async () => {
      const { rerender } = render(UseCheckboxGroupParentV110Host, {
        scenario: 'disabled-after-click',
        initialValue: [],
      });

      const parent = screen.getByTestId('parent');

      await fireEvent.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await rerender({
        scenario: 'disabled-after-click',
        initialValue: [],
        disabledValue: 'a',
      });
      await fireEvent.click(parent);

      expect(getCheckedValues()).toEqual(['a']);
    });

    it('keeps it unchecked when it was disabled after unchecking all', async () => {
      const { rerender } = render(UseCheckboxGroupParentV110Host, {
        scenario: 'disabled-after-click',
        initialValue: ['a'],
      });

      const parent = screen.getByTestId('parent');

      await fireEvent.click(parent);
      await fireEvent.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await rerender({
        scenario: 'disabled-after-click',
        initialValue: ['a'],
        disabledValue: 'a',
      });
      await fireEvent.click(parent);

      expect(getCheckedValues()).toEqual(['b', 'c']);
    });

    it('returns to the mixed value around it', async () => {
      const { rerender } = render(UseCheckboxGroupParentV110Host, {
        scenario: 'disabled-after-click',
        initialValue: ['a'],
      });

      const parent = screen.getByTestId('parent');

      await fireEvent.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await rerender({
        scenario: 'disabled-after-click',
        initialValue: ['a'],
        disabledValue: 'b',
      });
      await fireEvent.click(parent);
      expect(getCheckedValues()).toEqual(['b']);

      await fireEvent.click(parent);
      expect(getCheckedValues()).toEqual(['a', 'b']);
    });
  });

  it('checks every child once a child is enabled after checking all from an empty group', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, {
      scenario: 'enable-after-check-all-empty',
      initialValue: [],
    });

    const parent = screen.getByTestId('parent');

    await user.click(parent);
    expect(getCheckedValues()).toEqual(['a', 'b']);

    await user.click(screen.getByRole('button', { name: 'enable' }));
    expect(screen.getByTestId('c')).not.toHaveAttribute('data-disabled');

    await user.click(parent);
    expect(getCheckedValues()).toEqual(allValues);
  });

  it('checks every remaining child after unchecking all and the list shrinks', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, {
      scenario: 'shrink-list',
      initialValue: allValues,
    });

    const parent = screen.getByTestId('parent');

    await user.click(parent);
    expect(getCheckedValues()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'shrink' }));
    expect(screen.queryByTestId('c')).toBe(null);

    await user.click(parent);
    expect(parent).toHaveAttribute('aria-checked', 'true');
    expect(getCheckedValues(['a', 'b'])).toEqual(['a', 'b']);
  });

  it('checks every child after unchecking all and the list grows', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, {
      scenario: 'grow-list',
      initialValue: ['a', 'b'],
    });

    const parent = screen.getByTestId('parent');

    await user.click(parent);
    expect(getCheckedValues(['a', 'b'])).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'grow' }));
    expect(getCheckedValues()).toEqual([]);

    await user.click(parent);
    expect(getCheckedValues()).toEqual(allValues);
  });

  it('unchecks every child once a disabled checked child is enabled after checking all', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, {
      scenario: 'enable-disabled-checked-after-check-all',
    });

    const parent = screen.getByTestId('parent');

    await user.click(parent);
    expect(getCheckedValues()).toEqual(allValues);

    await user.click(screen.getByRole('button', { name: 'enable' }));
    expect(screen.getByTestId('c')).not.toHaveAttribute('data-disabled');

    await user.click(parent);
    expect(getCheckedValues()).toEqual([]);

    await user.click(parent);
    expect(getCheckedValues()).toEqual(['c']);
  });

  it('cycles an uncontrolled group through all, none and the mixed value', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, { scenario: 'uncontrolled-cycle' });

    const parent = screen.getByTestId('parent');
    expect(parent).toHaveAttribute('aria-checked', 'mixed');

    await user.click(parent);
    expect(getCheckedValues()).toEqual(allValues);

    await user.click(parent);
    expect(getCheckedValues()).toEqual([]);

    await user.click(parent);
    expect(getCheckedValues()).toEqual(['a']);
  });

  it('checks every child after a child is checked and unchecked following a full cycle', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, { scenario: 'child-toggle-after-cycle' });

    const parent = screen.getByTestId('parent');

    await user.click(parent);
    await user.click(parent);
    expect(getCheckedValues()).toEqual([]);

    await user.click(screen.getByTestId('b'));
    await user.click(screen.getByTestId('b'));
    expect(getCheckedValues()).toEqual([]);

    await user.click(parent);
    expect(getCheckedValues()).toEqual(allValues);
  });

  it('returns to the mixed value after a child change is canceled', async () => {
    const user = userEvent.setup();
    render(UseCheckboxGroupParentV110Host, {
      scenario: 'canceled-child-return-mixed',
      initialValue: ['a'],
    });

    const parent = screen.getByTestId('parent');

    await user.click(parent);
    await user.click(parent);
    expect(getCheckedValues()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'toggle canceling' }));
    await user.click(screen.getByTestId('b'));
    expect(getCheckedValues()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'toggle canceling' }));
    await user.click(parent);
    expect(getCheckedValues()).toEqual(['a']);
  });

  describe('value changed from outside', () => {
    it.each([
      { name: 'with nothing clicked', clicked: [], before: [], outsideValue: ['a'] },
      {
        name: 'after another child was clicked',
        clicked: ['a'],
        before: ['a'],
        outsideValue: ['b'],
      },
      {
        name: 'after the parent checked all',
        clicked: ['a', 'parent'],
        before: allValues,
        outsideValue: ['b'],
      },
      {
        name: 'after the parent unchecked all',
        clicked: ['a', 'parent', 'parent'],
        before: [],
        outsideValue: ['b'],
      },
    ])('returns to a mixed value set $name', async ({ clicked, before, outsideValue }) => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue,
      });

      const parent = screen.getByTestId('parent');

      for (const id of clicked) {
        await user.click(screen.getByTestId(id));
      }
      expect(getCheckedValues()).toEqual(before);

      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(parent).toHaveAttribute('aria-checked', 'mixed');
      expect(getCheckedValues()).toEqual(outsideValue);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(parent).toHaveAttribute('aria-checked', 'mixed');
      expect(getCheckedValues()).toEqual(outsideValue);
    });

    it('unchecks every child after all of them were checked from outside', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: allValues,
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      expect(parent).toHaveAttribute('aria-checked', 'mixed');

      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(parent).toHaveAttribute('aria-checked', 'true');
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(parent).toHaveAttribute('aria-checked', 'false');
      expect(getCheckedValues()).toEqual([]);
    });

    it('keeps the cycle when the same values are set from outside in another order', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: ['c', 'b', 'a'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(parent).toHaveAttribute('aria-checked', 'true');

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a']);
    });

    it('returns to the second of two mixed values set from outside', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: ['b'],
        otherOutsideValue: ['c'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      await user.click(parent);
      await user.click(screen.getByRole('button', { name: 'set outside' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(screen.getByRole('button', { name: 'set other outside' }));
      expect(getCheckedValues()).toEqual(['c']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['c']);
    });

    it('keeps a disabled child checked from outside while toggling the others', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: ['c'],
        disabledValues: ['b', 'c'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(getCheckedValues()).toEqual(['c']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a', 'c']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['c']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a', 'c']);
    });

    it('checks every child once a child is enabled after checking all around a disabled checked one', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: ['a'],
        disabledValues: ['a', 'c'],
        keepDisabled: 'a',
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByRole('button', { name: 'set outside' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a', 'b']);

      await user.click(screen.getByRole('button', { name: 'enable all' }));
      expect(screen.getByTestId('c')).not.toHaveAttribute('data-disabled');

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);
    });

    it('does not return to a mixed value that was cleared from outside', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, { scenario: 'outside-value' });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      expect(getCheckedValues()).toEqual(['a']);

      await user.click(screen.getByRole('button', { name: 'clear outside' }));
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);
    });

    it('treats an outside value after a canceled change as a new mixed value', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: ['b'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(screen.getByRole('button', { name: 'toggle canceling' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(screen.getByRole('button', { name: 'toggle canceling' }));
      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(getCheckedValues()).toEqual(['b']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['b']);
    });

    it('treats an outside value after an ignored change as a new mixed value', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'outside-value',
        outsideValue: ['b'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByRole('button', { name: 'toggle ignoring' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'toggle ignoring' }));
      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(getCheckedValues()).toEqual(['b']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['b']);
    });

    it('keeps the mixed value when a forced indeterminate change is canceled', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, { scenario: 'outside-value' });

      const parent = screen.getByTestId('parent');

      await user.click(screen.getByTestId('a'));
      await user.click(parent);
      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'toggle indeterminate' }));
      expect(parent).toHaveAttribute('aria-checked', 'mixed');
      await user.click(screen.getByRole('button', { name: 'toggle canceling' }));
      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'toggle canceling' }));
      await user.click(screen.getByRole('button', { name: 'toggle indeterminate' }));
      expect(parent).toHaveAttribute('aria-checked', 'false');

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a']);
    });
  });

  describe('value stored by onValueChange', () => {
    it('keeps the cycle when a change is landed synchronously', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'stored-by-handler',
        sync: true,
        initialValue: ['a'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(parent);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a']);
    });

    it('keeps the cycle when the handler filters the value', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'stored-by-handler',
        exclude: 'c',
        initialValue: ['a'],
      });

      const parent = screen.getByTestId('parent');

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a', 'b']);

      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      expect(getCheckedValues()).toEqual(['a']);
    });

    it.each([
      { name: 'an empty', value: [] as string[], requested: allValues },
      { name: 'a full', value: allValues, requested: [] as string[] },
      { name: 'a mixed', value: ['a'], requested: allValues },
    ])(
      'retries a parent change when $name group keeps the same selection in a new array',
      async ({ value, requested }) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(UseCheckboxGroupParentV110Host, {
          scenario: 'retry-same-selection',
          initialValue: value,
          onValueChange,
        });

        const parent = screen.getByTestId('parent');

        expect(getCheckedValues()).toEqual(value);
        await user.click(parent);
        expect(onValueChange.mock.lastCall?.[0]).toEqual(requested);
        expect(getCheckedValues()).toEqual(value);

        await user.click(parent);
        expect(onValueChange).toHaveBeenCalledTimes(2);
        expect(onValueChange.mock.lastCall?.[0]).toEqual(requested);
        expect(getCheckedValues()).toEqual(requested);
      },
    );

    it('keeps a child change that lands after the parent was clicked', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'stored-by-handler',
        deferred: true,
      });

      const parent = screen.getByTestId('parent');
      const land = screen.getByRole('button', { name: 'land' });

      await user.click(screen.getByTestId('a'));
      await user.click(parent);
      expect(getCheckedValues()).toEqual([]);

      await user.click(land);
      await user.click(land);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(parent);
      await user.click(land);
      expect(getCheckedValues()).toEqual([]);

      await user.click(parent);
      await user.click(land);
      expect(getCheckedValues()).toEqual(['a']);
    });

    it('returns to a mixed value set from outside while changes are deferred', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'stored-by-handler',
        deferred: true,
      });

      const parent = screen.getByTestId('parent');
      const land = screen.getByRole('button', { name: 'land' });

      await user.click(parent);
      await user.click(land);
      expect(getCheckedValues()).toEqual(allValues);

      await user.click(screen.getByRole('button', { name: 'set outside' }));
      expect(getCheckedValues()).toEqual(['b']);

      for (const checkedValues of [allValues, [], ['b']]) {
        await user.click(parent);
        await user.click(land);
        expect(getCheckedValues()).toEqual(checkedValues);
      }
    });

    it('keeps the cycle when a derived value rerenders before a deferred change lands', async () => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, {
        scenario: 'stored-by-handler',
        deferred: true,
        isDerived: true,
      });

      const parent = screen.getByTestId('parent');
      const land = screen.getByRole('button', { name: 'land' });
      const rerenderBtn = screen.getByRole('button', { name: 'rerender' });

      await user.click(screen.getByTestId('a'));
      await user.click(land);
      expect(getCheckedValues()).toEqual(['a']);

      for (const checkedValues of [allValues, [], ['a']]) {
        await user.click(parent);
        await user.click(rerenderBtn);
        await user.click(land);
        expect(getCheckedValues()).toEqual(checkedValues);
      }
    });
  });

  describe('nested group', () => {
    const leaves = ['x', 'y', 'n1', 'n2'];

    it.each([
      {
        name: 'outer parent returns to the value set by the nested parent',
        clicked: ['nested-parent'],
        before: ['n1', 'n2'],
        expected: [leaves, [], ['n1', 'n2']],
      },
      {
        name: 'outer parent checks all after a nested child is unchecked twice',
        clicked: ['outer-parent', 'n1', 'outer-parent', 'n1'],
        before: ['x', 'y', 'n2'],
        expected: [leaves],
      },
      {
        name: 'outer parent returns to its mixed value after a nested child is unchecked and checked',
        clicked: ['x', 'outer-parent', 'n1', 'n1'],
        before: leaves,
        expected: [[], ['x']],
      },
      {
        name: 'outer parent checks all after a nested child is checked following a full cycle',
        clicked: ['x', 'outer-parent', 'outer-parent', 'n1'],
        before: ['n1'],
        expected: [leaves, [], leaves],
      },
    ])('$name', async ({ clicked, before, expected }) => {
      const user = userEvent.setup();
      render(UseCheckboxGroupParentV110Host, { scenario: 'nested-group' });

      for (const id of clicked) {
        await user.click(screen.getByTestId(id));
      }
      expect(getCheckedValues(leaves)).toEqual(before);

      for (const checkedLeaves of expected) {
        await user.click(screen.getByTestId('outer-parent'));
        expect(getCheckedValues(leaves)).toEqual(checkedLeaves);
      }
    });
  });
});
