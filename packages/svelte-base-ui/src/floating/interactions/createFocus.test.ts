import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import CreateFocusHost from '../__fixtures__/CreateFocusHost.svelte';

describe('useFocus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('does not reopen when focus is restored after leaving the tab', async () => {
    render(CreateFocusHost, { props: { delay: 100 } });
    const button = screen.getByRole('button');

    button.focus();
    window.dispatchEvent(new Event('blur'));
    await fireEvent.focus(button);

    vi.advanceTimersByTime(200);
    await Promise.resolve();

    expect(screen.queryByRole('tooltip')).toBe(null);
  });
});
