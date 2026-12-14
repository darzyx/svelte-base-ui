import { expect, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import GroupHost from './__fixtures__/GroupHost.svelte';

describe('<Combobox.Group />', () => {
  describeConformance(Combobox.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
  }));

  it('should render group with label', () => {
    render(GroupHost, { label: 'Fruits', items: ['apple', 'banana'] });

    expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby');
    expect(screen.getByText('Fruits')).toBeVisible();
  });

  it('should associate label with group', () => {
    render(GroupHost, { label: 'Vegetables', items: ['carrot', 'lettuce'] });

    const group = screen.getByRole('group');
    const label = screen.getByText('Vegetables');
    expect(group).toHaveAttribute('aria-labelledby', label.id);
  });
});
