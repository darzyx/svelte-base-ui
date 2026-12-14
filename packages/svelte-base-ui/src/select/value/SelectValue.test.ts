import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectValueHost from '../__fixtures__/SelectValueHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.Value />', () => {
  describeConformance(Select.Value, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
  }));

  describe('prop: children', () => {
    it('accepts a snippet with a value parameter', async () => {
      const onChildren = vi.fn();
      render(SelectValueHost, { mode: 'children-fn', onChildren });

      fireEvent.click(screen.getByText('1'));
      await Promise.resolve();

      expect(onChildren.mock.calls[0]?.[0]).toBe('1');
      expect(onChildren.mock.calls[0]?.at(-1)).toBe('1');
    });

    it('overrides the text when children is a string', () => {
      render(SelectValueHost, { mode: 'children-string' });

      expect(screen.getByText('one')).not.toBe(null);
    });
  });

  describe('prop: items (object format)', () => {
    it('displays the label from items object when no children are provided', () => {
      render(SelectValueHost, { mode: 'items-obj-static' });

      expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');
    });

    it('updates the label when value changes with items object', async () => {
      const user = userEvent.setup();
      render(SelectValueHost, { mode: 'items-obj-dynamic' });

      expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');

      await user.click(screen.getByRole('button', { name: 'serif' }));
      expect(screen.getByTestId('value')).toHaveTextContent('Serif');

      await user.click(screen.getByRole('button', { name: 'mono' }));
      expect(screen.getByTestId('value')).toHaveTextContent('Monospace');
    });

    it('falls back to raw value when value is not in items object', () => {
      render(SelectValueHost, { mode: 'items-obj-fallback' });

      expect(screen.getByTestId('value')).toHaveTextContent('unknown');
    });

    it('supports Snippet labels in items object', () => {
      render(SelectValueHost, { mode: 'items-obj-snippet' });

      expect(screen.getByTestId('value').querySelector('span')).toHaveTextContent('Sans-serif');
    });

    it('can lookup null value', () => {
      render(SelectValueHost, { mode: 'items-obj-null' });

      expect(screen.getByTestId('value')).toHaveTextContent('Null');
    });
  });

  describe('prop: items (array format)', () => {
    it('displays the label from items array when no children are provided', () => {
      render(SelectValueHost, { mode: 'items-arr-static' });

      expect(screen.getByTestId('value')).toHaveTextContent('Serif');
    });

    it('updates the label when value changes with items array', async () => {
      const user = userEvent.setup();
      render(SelectValueHost, { mode: 'items-arr-dynamic' });

      expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');

      await user.click(screen.getByRole('button', { name: 'serif' }));
      expect(screen.getByTestId('value')).toHaveTextContent('Serif');

      await user.click(screen.getByRole('button', { name: 'mono' }));
      expect(screen.getByTestId('value')).toHaveTextContent('Monospace');
    });

    it('falls back to raw value when value is not in items array', () => {
      render(SelectValueHost, { mode: 'items-arr-fallback' });

      expect(screen.getByTestId('value')).toHaveTextContent('unknown');
    });

    it('supports Snippet labels in items array', () => {
      render(SelectValueHost, { mode: 'items-arr-snippet' });

      expect(screen.getByTestId('value').querySelector('strong')).toHaveTextContent('Bold Text');
    });

    it('is not stale after being updated', async () => {
      const user = userEvent.setup();
      render(SelectValueHost, { mode: 'items-arr-update' });

      expect(screen.getByTestId('value')).toHaveTextContent('a');

      await user.click(screen.getByRole('button', { name: 'update' }));
      expect(screen.getByTestId('value')).toHaveTextContent('a new');

      await user.click(screen.getByRole('button', { name: 'select c' }));
      expect(screen.getByTestId('value')).toHaveTextContent('c');
    });
  });

  describe('prop: itemToStringLabel', () => {
    it('uses custom itemToStringLabel function', () => {
      render(SelectValueHost, { mode: 'item-to-string-label' });

      expect(screen.getByTestId('value')).toHaveTextContent('Canada');
    });

    it('falls back to label/value properties when functions are not provided', () => {
      render(SelectValueHost, { mode: 'item-label-value-fallback' });

      expect(screen.getByTestId('value')).toHaveTextContent('Canada');

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).toHaveValue('CA');
    });
  });

  describe('prop: children (takes precedence over items)', () => {
    it('uses children string over items object', () => {
      render(SelectValueHost, { mode: 'children-over-obj' });

      expect(screen.getByTestId('value')).toHaveTextContent('Custom Text');
    });

    it('uses children snippet over items array', () => {
      render(SelectValueHost, { mode: 'children-fn-over-arr' });

      expect(screen.getByTestId('value')).toHaveTextContent('Custom: sans');
    });
  });

  it('changes text when the value changes', async () => {
    const user = userEvent.setup();
    render(SelectValueHost, { mode: 'changes-text' });

    await user.click(screen.getByText('initial'));

    await user.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getByTestId('value')).toHaveTextContent('1');

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByTestId('value')).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: 'null' }));
    expect(screen.getByTestId('value')).toHaveTextContent('initial');
  });

  describe('prop: multiple', () => {
    it('displays comma-separated labels for multiple values with items object', () => {
      render(SelectValueHost, { mode: 'multi-obj' });

      expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif, Serif');
    });

    it('displays comma-separated labels for multiple values with items array', () => {
      render(SelectValueHost, { mode: 'multi-arr' });

      expect(screen.getByTestId('value')).toHaveTextContent('Serif, Monospace');
    });

    it('supports Snippet labels for multiple selections', () => {
      render(SelectValueHost, { mode: 'multi-snippet' });

      const value = screen.getByTestId('value');
      expect(value.querySelector('strong')).toHaveTextContent('Bold Text');
      expect(value.querySelector('em')).toHaveTextContent('Italic Text');
      expect(value).toHaveTextContent('Bold Text, Italic Text');
    });

    it('falls back to raw values when no items are provided', () => {
      render(SelectValueHost, { mode: 'multi-raw' });

      expect(screen.getByTestId('value')).toHaveTextContent('serif, mono');
    });

    it('displays single value when only one value is selected in multiple mode', () => {
      render(SelectValueHost, { mode: 'multi-single' });

      expect(screen.getByTestId('value')).toHaveTextContent('sans');
    });

    it('displays empty when no values are selected in multiple mode', () => {
      render(SelectValueHost, { mode: 'multi-empty' });

      expect(screen.getByTestId('value')).toHaveTextContent('');
    });

    it('children snippet receives array of values in multiple mode', () => {
      const onChildren = vi.fn();
      render(SelectValueHost, { mode: 'multi-children-fn', onChildren });

      expect(onChildren.mock.calls[0]?.[0]).toEqual(['sans', 'serif']);
      expect(screen.getByText('Selected: sans + serif')).not.toBe(null);
    });

    it('children prop takes precedence over items in multiple mode', () => {
      render(SelectValueHost, { mode: 'multi-children-over-items' });

      expect(screen.getByTestId('value')).toHaveTextContent('Custom Multiple Text');
    });

    it('defaults to empty array when no value is provided', () => {
      const onChildren = vi.fn();
      render(SelectValueHost, { mode: 'multi-default-empty', onChildren });

      expect(onChildren.mock.calls[0]?.[0]).toEqual([]);
    });
  });

  describe('prop: placeholder', () => {
    it('displays placeholder when no value is selected', () => {
      render(SelectValueHost, { mode: 'placeholder-no-value' });

      expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
    });

    it('displays placeholder when value is null', () => {
      render(SelectValueHost, { mode: 'placeholder-null-value' });

      expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
    });

    it('does not display placeholder when value is selected', () => {
      render(SelectValueHost, { mode: 'placeholder-selected' });

      expect(screen.getByTestId('value')).toHaveTextContent('option1');
    });

    it('children prop takes precedence over placeholder', () => {
      render(SelectValueHost, { mode: 'placeholder-children-string' });

      expect(screen.getByTestId('value')).toHaveTextContent('Custom Text');
    });

    it('children snippet takes precedence over placeholder', () => {
      render(SelectValueHost, { mode: 'placeholder-children-fn' });

      expect(screen.getByTestId('value')).toHaveTextContent('Function fallback');
    });

    it('null item label in items takes precedence over placeholder', () => {
      render(SelectValueHost, { mode: 'placeholder-null-item-label' });

      expect(screen.getByTestId('value')).toHaveTextContent('None');
    });

    it('uses placeholder when items have null value without label', () => {
      render(SelectValueHost, { mode: 'placeholder-null-item-no-label' });

      expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
    });

    it('displays placeholder when object items do not have a null key', () => {
      render(SelectValueHost, { mode: 'placeholder-obj-no-null' });

      expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
    });

    it('null key label in object items takes precedence over placeholder', () => {
      render(SelectValueHost, { mode: 'placeholder-obj-with-null' });

      expect(screen.getByTestId('value')).toHaveTextContent('None');
    });

    it('supports Snippet as placeholder', () => {
      render(SelectValueHost, { mode: 'placeholder-snippet' });

      expect(screen.getByTestId('placeholder')).toHaveTextContent('Select an option');
    });
  });
});
