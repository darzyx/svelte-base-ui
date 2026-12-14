import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { describeConformance } from '../../test/describeConformance.js';
import { Autocomplete } from '../../autocomplete/index.js';
import { Combobox } from '../../combobox/index.js';
import { Select } from '../../select/index.js';
import ListboxSeparator from './ListboxSeparator.svelte';

describe('<ListboxSeparator />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(ListboxSeparator, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('has role="presentation" and defaults to horizontal', () => {
    render(ListboxSeparator, { props: { 'data-testid': 'separator' } });

    const separator = screen.getByTestId('separator');
    expect(separator).toHaveAttribute('role', 'presentation');
    expect(separator).toHaveAttribute('data-orientation', 'horizontal');
    expect(separator).not.toHaveAttribute('aria-orientation');
  });

  describe('prop: orientation', () => {
    it.each([{ orientation: 'horizontal' as const }, { orientation: 'vertical' as const }])(
      'sets data-orientation to $orientation',
      ({ orientation }) => {
        render(ListboxSeparator, { props: { orientation, 'data-testid': 'separator' } });

        const separator = screen.getByTestId('separator');
        expect(separator).toHaveAttribute('data-orientation', orientation);
        expect(separator).not.toHaveAttribute('aria-orientation');
      },
    );
  });

  describe.each([
    ['Autocomplete.Separator', Autocomplete.Separator],
    ['Combobox.Separator', Combobox.Separator],
    ['Select.Separator', Select.Separator],
  ] as const)('%s', (_, SeparatorComponent) => {
    it('exposes the listbox separator behavior', () => {
      render(SeparatorComponent, { props: { 'data-testid': 'separator' } });

      const element = screen.getByTestId('separator');
      expect(element).toHaveAttribute('role', 'presentation');
      expect(element).toHaveAttribute('data-orientation', 'horizontal');
      expect(element).not.toHaveAttribute('aria-orientation');
    });
  });
});
