import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import type { CheckboxRootChangeEventDetails } from '../checkbox/index.js';
import type { CheckboxGroupChangeEventDetails } from './types.js';
import UseCheckboxGroupParentHost from './__fixtures__/UseCheckboxGroupParentHost.svelte';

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
  });
});
