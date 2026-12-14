import { expect, describe, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import { INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY } from '../utils/createInitialLiveRegionTextMutation.svelte.js';
import EmptyHost from './__fixtures__/EmptyHost.svelte';

describe('<Combobox.Empty />', () => {
  describeConformance(Combobox.Empty, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-popup' },
    skipHydration: true, // Portal renders nothing on SSR
  }));

  it('renders when there are no filtered items', () => {
    render(EmptyHost, { items: [] });

    expect(screen.getByTestId('empty')).toHaveTextContent('No results');
    expect(screen.getByTestId('empty')).toHaveAttribute('role', 'status');
  });

  it('does not render when there are items', () => {
    render(EmptyHost, { items: ['a'] });
    expect(screen.queryByText(/No results/)).toBe(null);
  });

  it('renders when the search query matches no items', () => {
    render(EmptyHost, { items: ['a', 'b', 'c'], defaultInputValue: 'd' });
    expect(screen.getByTestId('empty')).toHaveTextContent('No results');
  });

  it('does not render when the search query matches an item', () => {
    render(EmptyHost, { items: ['a', 'b', 'c'], defaultInputValue: 'c' });
    expect(screen.queryByText(/No results/)).toBe(null);
  });

  describe('a11y', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('removes the initial text mutation after the reset delay', () => {
      render(EmptyHost, { items: [] });

      expect(screen.getByRole('status')).toBe(screen.getByTestId('empty'));
      expect(screen.getByTestId('empty').textContent).toBe('No results\u2060');

      vi.advanceTimersByTime(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

      expect(screen.getByTestId('empty').textContent).toBe('No results');
    });

    it('updates the live region immediately when the empty content appears after mount', async () => {
      const { rerender } = render(EmptyHost, { items: ['a'] });

      expect(screen.getByTestId('empty')).toHaveTextContent('');
      expect(screen.getByRole('status')).toBe(screen.getByTestId('empty'));

      await rerender({ items: [] });

      expect(screen.getByTestId('empty')).toHaveTextContent('No results');
    });

    it('preserves a custom render prop on the visible element', () => {
      render(EmptyHost, { items: [], customRender: true });

      expect(screen.getByTestId('custom-empty').tagName).toBe('P');
      expect(screen.getByRole('status')).toBe(screen.getByTestId('custom-empty'));
      expect(screen.getByTestId('custom-empty').textContent).toBe('No results\u2060');

      vi.advanceTimersByTime(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

      expect(screen.getByTestId('custom-empty').textContent).toBe('No results');
    });
  });
});
