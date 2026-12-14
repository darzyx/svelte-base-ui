import { expect, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ValueHost from './__fixtures__/ValueHost.svelte';

describe('<Combobox.Value />', () => {
  describe('prop: children', () => {
    it('renders current selected value via snippet child', () => {
      render(ValueHost, { mode: 'fn-child', defaultValue: 'b' });
      expect(screen.getByTestId('value')).toHaveTextContent('b');
    });

    it('renders snippet child with null when no value selected', () => {
      render(ValueHost, { mode: 'fn-child' });
      expect(screen.getByTestId('value')).toHaveTextContent('null');
    });

    it('renders snippet child with complex objects', () => {
      const complexValue = { id: 1, name: 'Test', nested: { data: 'value' } };
      render(ValueHost, { mode: 'fn-complex', defaultValue: complexValue });
      expect(screen.getByTestId('value')).toHaveTextContent('Test (1)');
    });

    it('overrides the value display when children is static content', () => {
      render(ValueHost, { mode: 'static-child' });
      expect(screen.getByText('Custom Display Text')).not.toBe(null);
    });

    it('renders complex static children', () => {
      render(ValueHost, { mode: 'complex-static-child' });
      const element = screen.getByTestId('complex');
      expect(element.querySelector('strong')).toHaveTextContent('Bold');
      expect(element.querySelector('em')).toHaveTextContent('italic');
    });
  });

  describe('selected value with label property', () => {
    it('renders label from selected value object', () => {
      render(ValueHost, { defaultValue: { value: 'test', label: 'Test Label' } });
      expect(screen.getByTestId('value')).toHaveTextContent('Test Label');
    });

    it('renders Snippet label from selected value object', () => {
      render(ValueHost, { mode: 'snippet-label-object' });
      expect(screen.getByTestId('label-node')).toHaveTextContent('Formatted Label');
    });

    it('handles selected value with null label', () => {
      render(ValueHost, { defaultValue: { value: 'test', label: null } });
      expect(screen.getByTestId('value')).toHaveTextContent('test');
    });
  });

  describe('items array format', () => {
    it('renders null item label from items array when no value selected', () => {
      const items = [
        { value: null, label: 'Select item' },
        { value: 'a', label: 'A' },
      ];
      render(ValueHost, { items });
      expect(screen.getByTestId('value')).toHaveTextContent('Select item');
    });

    it('renders null item label when input is inside popup and no defaultValue', () => {
      const items = [
        { value: null, label: 'Select country' },
        { value: 'united-kingdom', label: 'United Kingdom' },
      ];
      render(ValueHost, { mode: 'input-inside-popup', items });
      expect(screen.getByTestId('value')).toHaveTextContent('Select country');
    });

    it('displays the label from items array when value is selected', () => {
      const items = [
        { value: 'sans', label: 'Sans-serif' },
        { value: 'serif', label: 'Serif' },
        { value: 'mono', label: 'Monospace' },
      ];
      render(ValueHost, { defaultValue: items[1], items });
      expect(screen.getByTestId('value')).toHaveTextContent('Serif');
    });

    it('updates the label when value changes with items array', async () => {
      const user = userEvent.setup();
      render(ValueHost, { mode: 'controlled-buttons' });

      expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');

      await user.click(screen.getByRole('button', { name: 'serif' }));
      expect(screen.getByTestId('value')).toHaveTextContent('Serif');

      await user.click(screen.getByRole('button', { name: 'mono' }));
      expect(screen.getByTestId('value')).toHaveTextContent('Monospace');

      await user.click(screen.getByRole('button', { name: 'clear' }));
      expect(screen.getByTestId('value')).toHaveTextContent('');
    });

    it('supports Snippet labels in items array', () => {
      render(ValueHost, { mode: 'snippet-label-items' });
      expect(screen.getByTestId('value').querySelector('strong')).toHaveTextContent('Bold Text');
    });

    it('handles duplicate values in items array (uses first match)', () => {
      const items = [
        { value: 'test', label: 'First Label' },
        { value: 'test', label: 'Second Label' },
        { value: 'other', label: 'Other' },
      ];
      render(ValueHost, { defaultValue: items[0], items });
      expect(screen.getByTestId('value')).toHaveTextContent('First Label');
    });

    it('is not stale after items are updated', async () => {
      const user = userEvent.setup();
      render(ValueHost, { mode: 'update-items' });

      expect(screen.getByTestId('value')).toHaveTextContent('a');

      await user.click(screen.getByRole('button', { name: 'update' }));
      expect(screen.getByTestId('value')).toHaveTextContent('a new');

      await user.click(screen.getByRole('button', { name: 'select c' }));
      expect(screen.getByTestId('value')).toHaveTextContent('c');
    });
  });

  describe('grouped items', () => {
    it('handles grouped items correctly', () => {
      const items = [
        {
          value: 'fonts',
          items: [
            { value: 'sans', label: 'Sans-serif' },
            { value: 'serif', label: 'Serif' },
          ],
        },
        {
          value: 'sizes',
          items: [
            { value: 'small', label: 'Small' },
            { value: 'large', label: 'Large' },
          ],
        },
      ];
      render(ValueHost, { defaultValue: items[0]!.items[1], items });
      expect(screen.getByTestId('value')).toHaveTextContent('Serif');
    });

    it('handles null items in grouped structure', () => {
      const items = [
        {
          value: 'options',
          items: [
            { value: null, label: 'None selected' },
            { value: 'option1', label: 'Option 1' },
          ],
        },
      ];
      render(ValueHost, { items });
      expect(screen.getByTestId('value')).toHaveTextContent('None selected');
    });
  });

  describe('multiple selection', () => {
    it('displays comma-separated labels from items array', () => {
      const items = [
        { value: 'sans', label: 'Sans-serif' },
        { value: 'serif', label: 'Serif' },
        { value: 'mono', label: 'Monospace' },
      ];
      render(ValueHost, { defaultValue: [items[0], items[1]], items, multiple: true });
      expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif, Serif');
    });

    it('supports Snippet labels for multiple selections', () => {
      render(ValueHost, { mode: 'snippet-label-multiple' });
      const value = screen.getByTestId('value');
      expect(value.querySelector('strong')).toHaveTextContent('Bold Text');
      expect(value.querySelector('em')).toHaveTextContent('Italic Text');
      expect(value).toHaveTextContent('Bold Text, Italic Text');
    });

    it('falls back to raw values when items are not provided', () => {
      render(ValueHost, { defaultValue: ['serif', 'mono'], multiple: true });
      expect(screen.getByTestId('value')).toHaveTextContent('serif, mono');
    });
  });

  describe('primitive values', () => {
    it('handles string values correctly', () => {
      render(ValueHost, { defaultValue: 'test-string' });
      expect(screen.getByTestId('value')).toHaveTextContent('test-string');
    });

    it('handles number values correctly', () => {
      render(ValueHost, { defaultValue: 42 });
      expect(screen.getByTestId('value')).toHaveTextContent('42');
    });

    it('handles boolean values correctly', () => {
      render(ValueHost, { defaultValue: true });
      expect(screen.getByTestId('value')).toHaveTextContent('true');
    });
  });

  describe('prop: itemToStringLabel', () => {
    it('uses custom itemToStringLabel function', () => {
      const customItemToStringLabel = (item: any) => {
        if (item && typeof item === 'object' && 'name' in item) {
          return `Custom: ${item.name}`;
        }
        return String(item);
      };
      const complexItem = { id: 1, name: 'Test Item' };
      render(ValueHost, {
        defaultValue: complexItem,
        itemToStringLabel: customItemToStringLabel,
      });
      expect(screen.getByTestId('value')).toHaveTextContent('Custom: Test Item');
    });
  });

  describe('prop: placeholder', () => {
    it('displays placeholder when no value is selected', () => {
      render(ValueHost, { placeholder: 'Select an option' });
      expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
    });

    it('does not display placeholder when value is selected', () => {
      render(ValueHost, { defaultValue: 'option1', placeholder: 'Select an option' });
      expect(screen.getByTestId('value')).toHaveTextContent('option1');
    });

    it('children prop takes precedence over placeholder', () => {
      render(ValueHost, { mode: 'placeholder-static-child' });
      expect(screen.getByTestId('value')).toHaveTextContent('Custom Text');
    });

    it('children snippet takes precedence over placeholder', () => {
      render(ValueHost, { mode: 'placeholder-fn-child' });
      expect(screen.getByTestId('value')).toHaveTextContent('Function fallback');
    });

    it('null item label in items takes precedence over placeholder', () => {
      const items = [
        { value: null, label: 'None' },
        { value: 'option1', label: 'Option 1' },
      ];
      render(ValueHost, { items, placeholder: 'Select an option' });
      expect(screen.getByTestId('value')).toHaveTextContent('None');
    });

    it('uses placeholder when items have null value without label', () => {
      const items = [
        { value: null, label: null },
        { value: 'option1', label: 'Option 1' },
      ];
      render(ValueHost, { items, placeholder: 'Select an option' });
      expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
    });

    it('supports Snippet as placeholder', () => {
      render(ValueHost, { mode: 'placeholder-snippet' });
      expect(screen.getByTestId('placeholder')).toHaveTextContent('Select an option');
    });

    it('displays placeholder when multiple mode has empty array', () => {
      render(ValueHost, { multiple: true, defaultValue: [], placeholder: 'Select options' });
      expect(screen.getByTestId('value')).toHaveTextContent('Select options');
    });
  });
});
