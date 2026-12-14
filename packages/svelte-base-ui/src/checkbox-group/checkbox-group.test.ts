import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { CheckboxGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import CheckboxGroupTestHost from './__fixtures__/CheckboxGroupTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<CheckboxGroup />', () => {
  describeConformance(CheckboxGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('toggles individual items and synchronizes parent indeterminate/checked state', async () => {
    const onValueChange = vi.fn();
    render(CheckboxGroupTestHost, { onValueChange });

    const parent = screen.getByTestId('cb-parent');
    const apple = screen.getByTestId('cb-apple');
    const banana = screen.getByTestId('cb-banana');
    const cherry = screen.getByTestId('cb-cherry');

    expect(parent.getAttribute('aria-checked')).toBe('mixed');
    expect(apple.getAttribute('aria-checked')).toBe('true');
    expect(banana.getAttribute('aria-checked')).toBe('false');

    // Clicking parent selects all items
    await fireEvent.click(parent);
    expect(parent.getAttribute('aria-checked')).toBe('true');
    expect(banana.getAttribute('aria-checked')).toBe('true');
    expect(cherry.getAttribute('aria-checked')).toBe('true');

    // Clicking parent again clears all items
    await fireEvent.click(parent);
    expect(parent.getAttribute('aria-checked')).toBe('false');
    expect(apple.getAttribute('aria-checked')).toBe('false');
    expect(onValueChange).toHaveBeenCalled();
  });

  it('respects canceled onValueChange and disabled group state', async () => {
    const onValueChange = vi.fn((_val: string[], details: { cancel: () => void }) => {
      details.cancel();
    });
    render(CheckboxGroupTestHost, { onValueChange });

    const banana = screen.getByTestId('cb-banana');
    await fireEvent.click(banana);
    expect(banana.getAttribute('aria-checked')).toBe('false');
  });

  it('disables all child checkboxes when group disabled=true and submits checked values in FormData', async () => {
    const { rerender } = render(CheckboxGroupTestHost, {
      defaultValue: ['apple', 'cherry'],
      inForm: true,
    });
    const form = screen.getByTestId('cb-form') as HTMLFormElement;
    expect(new FormData(form).getAll('fruits')).toEqual(['apple', 'cherry']);

    await rerender({ defaultValue: ['apple', 'cherry'], disabled: true, inForm: true });
    expect(screen.getByTestId('cb-group')).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('cb-apple')).toHaveAttribute('data-disabled', '');
    expect(screen.getByTestId('cb-banana')).toHaveAttribute('data-disabled', '');
    await fireEvent.click(screen.getByTestId('cb-banana'));
    expect(screen.getByTestId('cb-banana').getAttribute('aria-checked')).toBe('false');
  });
});
