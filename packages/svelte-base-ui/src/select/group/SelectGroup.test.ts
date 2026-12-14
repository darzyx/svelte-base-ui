import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectSmallPartsHost from '../__fixtures__/SelectSmallPartsHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.Group />', () => {
  describeConformance(Select.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
  }));

  it('should render group with label', () => {
    render(SelectSmallPartsHost, { mode: 'group-with-label' });

    expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby');
    expect(screen.getByText('Fruits')).toBeVisible();
  });

  it('should associate label with group', () => {
    render(SelectSmallPartsHost, { mode: 'group-associate' });

    const group = screen.getByRole('group');
    const label = screen.getByText('Vegetables');
    expect(group).toHaveAttribute('aria-labelledby', label.id);
  });
});
