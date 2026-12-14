import { expect, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import GroupLabelHost from './__fixtures__/GroupLabelHost.svelte';

describe('<Combobox.GroupLabel />', () => {
  describeConformance(Combobox.GroupLabel, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-group' },
  }));

  describe('a11y attributes', () => {
    it('wires to group aria-labelledby', () => {
      render(GroupLabelHost);

      const group = screen.getByRole('group');
      const label = screen.getByText('Label');
      expect(group).toHaveAttribute('aria-labelledby', label.id);
    });

    it('is hidden from the accessibility tree by default', () => {
      render(GroupLabelHost);
      expect(screen.getByText('Label')).toHaveAttribute('aria-hidden', 'true');
    });

    it('allows overriding aria-hidden', () => {
      render(GroupLabelHost, { overrideAriaHidden: true });
      expect(screen.getByText('Label')).not.toHaveAttribute('aria-hidden');
    });

    it('uses provided id in aria-labelledby', () => {
      render(GroupLabelHost, { labelId: 'test-group' });
      expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'test-group');
    });

    it('does not let an older label cleanup clear a newer label', async () => {
      const { rerender } = render(GroupLabelHost, { mode: 'swap', labels: 'old' });

      const group = screen.getByRole('group');
      expect(group).toHaveAttribute('aria-labelledby', 'old-label');

      await rerender({ mode: 'swap', labels: 'both' });
      expect(group).toHaveAttribute('aria-labelledby', 'new-label');

      await rerender({ mode: 'swap', labels: 'new' });
      expect(group).toHaveAttribute('aria-labelledby', 'new-label');
    });
  });
});
