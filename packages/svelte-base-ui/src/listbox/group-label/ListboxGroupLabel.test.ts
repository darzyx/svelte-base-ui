import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { describeConformance } from '../../test/describeConformance.js';
import { ListboxPreview as Listbox } from '../index.js';
import ListboxGroupWrapper from '../__fixtures__/ListboxGroupWrapper.svelte';
import ListboxGroupHost from '../__fixtures__/ListboxGroupHost.svelte';

describe('<Listbox.GroupLabel />', () => {
  describeConformance(Listbox.GroupLabel, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ListboxGroupWrapper,
  }));

  describe('a11y attributes', () => {
    it('is hidden from the accessibility tree, since it names the group', () => {
      render(ListboxGroupHost, { showLabel: true });

      expect(screen.getByText('Fruits')).toHaveAttribute('aria-hidden', 'true');
    });

    it('allows overriding aria-hidden', () => {
      render(ListboxGroupHost, { showLabel: true, overrideAriaHidden: true });

      expect(screen.getByText('Fruits')).not.toHaveAttribute('aria-hidden');
    });
  });
});
