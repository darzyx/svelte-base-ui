import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectSmallPartsHost from '../__fixtures__/SelectSmallPartsHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.GroupLabel />', () => {
  describeConformance(Select.GroupLabel, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'group' },
  }));

  it('is hidden from the accessibility tree by default', () => {
    render(SelectSmallPartsHost, { mode: 'group-label-default' });

    expect(screen.getByText('Fruits')).toHaveAttribute('aria-hidden', 'true');
  });

  it('allows overriding aria-hidden', () => {
    render(SelectSmallPartsHost, { mode: 'group-label-override' });

    expect(screen.getByText('Fruits')).not.toHaveAttribute('aria-hidden');
  });

  it('throws a descriptive error when rendered outside <Select.Group>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(SelectSmallPartsHost, { mode: 'group-label-outside' })).toThrow(
        'Base UI: SelectGroupContext is missing. SelectGroup parts must be placed within <Select.Group>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('removes the group aria-labelledby attribute when unmounted', async () => {
    const { rerender } = render(SelectSmallPartsHost, {
      mode: 'group-label-unmount',
      labelMounted: true,
    });

    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('aria-labelledby', 'group-label');

    await rerender({ mode: 'group-label-unmount', labelMounted: false });

    expect(screen.queryByText('Fruits')).toBe(null);
    expect(group).not.toHaveAttribute('aria-labelledby');
  });

  it('does not let an older label cleanup clear a newer label', async () => {
    const { rerender } = render(SelectSmallPartsHost, {
      mode: 'group-label-overlap',
      labels: 'old',
    });

    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('aria-labelledby', 'old-label');

    await rerender({ mode: 'group-label-overlap', labels: 'both' });
    expect(group).toHaveAttribute('aria-labelledby', 'new-label');

    await rerender({ mode: 'group-label-overlap', labels: 'new' });
    expect(group).toHaveAttribute('aria-labelledby', 'new-label');
  });

  it('updates explicit and generated ids independently of attachment churn', async () => {
    const firstDetach = vi.fn();
    const firstAttach = vi.fn(() => firstDetach);
    const secondAttach = vi.fn();

    const { rerender } = render(SelectSmallPartsHost, {
      mode: 'group-label-id-switch',
      labelId: undefined,
      labelAttachment: firstAttach,
    });

    const group = screen.getByRole('group');
    const label = screen.getByText('Fruits');
    const generatedId = label.id;
    expect(group).toHaveAttribute('aria-labelledby', generatedId);

    await rerender({
      mode: 'group-label-id-switch',
      labelId: 'custom-label',
      labelAttachment: secondAttach,
    });
    expect(group).toHaveAttribute('aria-labelledby', 'custom-label');
    expect(firstDetach).toHaveBeenCalledTimes(1);
    expect(secondAttach).toHaveBeenLastCalledWith(label);

    await rerender({
      mode: 'group-label-id-switch',
      labelId: undefined,
      labelAttachment: secondAttach,
    });
    expect(group).toHaveAttribute('aria-labelledby', generatedId);
  });
});
