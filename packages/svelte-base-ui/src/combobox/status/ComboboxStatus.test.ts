import { expect, describe, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import { INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY } from '../utils/createInitialLiveRegionTextMutation.svelte.js';
import StatusHost from './__fixtures__/StatusHost.svelte';

describe('<Combobox.Status />', () => {
  describeConformance(Combobox.Status, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('renders only when open', async () => {
    const user = userEvent.setup();
    render(StatusHost, { defaultOpen: false, text: 'Searching…' });

    expect(screen.queryByTestId('status')).toBe(null);
    await user.click(screen.getByTestId('input'));
    await waitFor(() => expect(screen.getByTestId('status')).not.toBe(null));
  });

  describe('a11y', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('removes the initial text mutation after the reset delay', () => {
      render(StatusHost, { defaultOpen: true, text: 'Searching…' });

      expect(screen.getByRole('status')).toBe(screen.getByTestId('status'));
      expect(screen.getByTestId('status').textContent).toBe('Searching…\u2060');

      vi.advanceTimersByTime(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

      expect(screen.getByTestId('status').textContent).toBe('Searching…');
    });

    it('updates content immediately after the live region has mounted', async () => {
      const { rerender } = render(StatusHost, { defaultOpen: true, text: '' });

      expect(screen.getByRole('status')).toBe(screen.getByTestId('status'));
      expect(screen.getByTestId('status')).toHaveTextContent('');

      await rerender({ defaultOpen: true, text: 'Searching…' });

      expect(screen.getByTestId('status')).toHaveTextContent('Searching…');
    });

    it('preserves a custom render prop on the visible element', () => {
      render(StatusHost, { defaultOpen: true, text: 'Searching…', customRender: true });

      expect(screen.getByTestId('custom-status').tagName).toBe('P');
      expect(screen.getByRole('status')).toBe(screen.getByTestId('custom-status'));
      expect(screen.getByTestId('custom-status').textContent).toBe('Searching…\u2060');

      vi.advanceTimersByTime(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

      expect(screen.getByTestId('custom-status').textContent).toBe('Searching…');
    });

    it('restores the marker before unmounting during the reset delay', () => {
      const { unmount } = render(StatusHost, { defaultOpen: true, text: 'Searching…' });

      const status = screen.getByTestId('status');
      expect(status.textContent).toBe('Searching…\u2060');

      unmount();

      expect(status.textContent).toBe('Searching…');
    });
  });
});
