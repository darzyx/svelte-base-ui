import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { describeConformance } from '../../test/describeConformance.js';
import { ListboxPreview as Listbox } from '../index.js';
import ListboxListWrapper from '../__fixtures__/ListboxListWrapper.svelte';
import ListboxGroupHost from '../__fixtures__/ListboxGroupHost.svelte';

describe('<Listbox.Group />', () => {
  describeConformance(Listbox.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ListboxListWrapper,
  }));

  it('associates the label with the group', () => {
    render(ListboxGroupHost, { showLabel: true });

    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-labelledby',
      screen.getByText('Fruits').id,
    );
    expect(screen.getByRole('group')).toHaveAccessibleName('Fruits');
  });

  it('removes the association when the label unmounts', async () => {
    const { rerender } = render(ListboxGroupHost, { showLabel: true });
    expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby');

    await rerender({ showLabel: false });
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
  });
});
