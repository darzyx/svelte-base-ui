import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Field, type FieldItemState } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import FieldItemHost from './__fixtures__/FieldItemHost.svelte';

describe('<Field.Item />', () => {
  describeConformance(Field.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Field.Root,
    renderTag: 'div',
  }));

  describe('prop: disabled', () => {
    it('reflects disabled state on the item', () => {
      const renderItem = vi.fn((_state: FieldItemState) => {});

      render(FieldItemHost, { scenario: 'disabled-state', onRenderState: renderItem });

      expect(screen.getByTestId('item')).toHaveAttribute('data-disabled');
      expect(renderItem.mock.lastCall?.[0].disabled).toBe(true);
    });

    it('disables a wrapped checkbox', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn((_value: unknown) => {});

      render(FieldItemHost, { scenario: 'disabled-checkbox', onValueChange });

      const [checkbox1, checkbox2] = screen.getAllByRole('checkbox');
      await user.click(checkbox1);
      expect(onValueChange.mock.calls.length).toBe(0);
      await user.click(checkbox2);
      expect(onValueChange.mock.calls.length).toBe(1);
    });

    it('disables a wrapped radio', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn((_value: unknown) => {});

      render(FieldItemHost, { scenario: 'disabled-radio', onValueChange });

      const [radio1, radio2] = screen.getAllByRole('radio');
      await user.click(radio1);
      expect(onValueChange.mock.calls.length).toBe(0);
      await user.click(radio2);
      expect(onValueChange.mock.calls.length).toBe(1);
    });
  });

  it('associates a Field.Item label with a parent checkbox', async () => {
    const user = userEvent.setup();
    render(FieldItemHost, { scenario: 'parent-checkbox-label' });

    const label = screen.getByText('Toggle all').closest('label') as HTMLLabelElement;
    const parent = screen.getByTestId('parent');

    expect(label).toHaveAttribute('for');
    expect(label.control).toHaveAttribute('type', 'checkbox');
    await user.click(screen.getByText('Toggle all'));
    expect(parent).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('a')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('b')).toHaveAttribute('aria-checked', 'true');
  });
});
