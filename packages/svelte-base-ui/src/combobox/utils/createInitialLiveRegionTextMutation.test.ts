import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY } from './createInitialLiveRegionTextMutation.svelte.js';
import LiveRegionMutationHost from './__fixtures__/LiveRegionMutationHost.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('createInitialLiveRegionTextMutation', () => {
  it('does nothing when its attachment is not attached', () => {
    render(LiveRegionMutationHost, { scenario: 'unattached' });

    expect(screen.getByTestId('status')).toHaveTextContent('Status');
  });

  it('marks the text when the element appears after mount', async () => {
    const { rerender } = render(LiveRegionMutationHost, { scenario: 'appear', present: false });

    expect(screen.queryByTestId('status')).toBe(null);

    await rerender({ scenario: 'appear', present: true });

    expect(screen.getByTestId('status').firstChild).toHaveProperty('nodeValue', 'Ready\u2060');
  });

  it('skips empty text nodes when finding the announcement text', () => {
    const text = document.createTextNode('Status');
    const empty = document.createTextNode('');

    render(LiveRegionMutationHost, { scenario: 'skip-empty', nodes: [text, empty] });

    expect(text.data).toBe('Status\u2060');
    expect(empty.data).toBe('');
  });

  it('does not overwrite text that changes before the reset', () => {
    vi.useFakeTimers();

    render(LiveRegionMutationHost, { scenario: 'reset' });
    const status = screen.getByTestId('status');
    status.firstChild!.nodeValue = 'Updated';

    vi.advanceTimersByTime(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

    expect(status).toHaveTextContent('Updated');
  });
});
