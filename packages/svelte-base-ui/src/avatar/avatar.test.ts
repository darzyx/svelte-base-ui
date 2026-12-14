import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Avatar } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import AvatarTestHost from './__fixtures__/AvatarTestHost.svelte';

describe('<Avatar />', () => {
  describeConformance(Avatar.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    renderTag: 'span',
  }));

  describeConformance(Avatar.Fallback, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: Avatar.Root,
    renderTag: 'span',
  }));

  it('renders fallback when no src is provided', () => {
    const onStatus = vi.fn();
    const { getByTestId, queryByTestId } = render(AvatarTestHost, {
      onLoadingStatusChange: onStatus,
    });
    expect(getByTestId('fallback')).toHaveTextContent('JD');
    expect(queryByTestId('image')).toBeNull();
    expect(onStatus).toHaveBeenCalledWith('error');
  });

  it('respects fallback delay before showing fallback', async () => {
    vi.useFakeTimers();
    try {
      const { queryByTestId } = render(AvatarTestHost, { delay: 200 });
      expect(queryByTestId('fallback')).toBeNull();
      vi.advanceTimersByTime(200);
      await tick();
      expect(queryByTestId('fallback')).toHaveTextContent('JD');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps image mounted with keepMounted and hides fallback after load', async () => {
    const { getByTestId, queryByTestId } = render(AvatarTestHost, {
      src: 'https://example.com/a.png',
      keepMounted: true,
    });
    const img = getByTestId('image');
    expect(img).toBeInTheDocument();
    await fireEvent.load(img);
    await tick();
    expect(queryByTestId('fallback')).toBeNull();
    expect(img).not.toHaveAttribute('aria-hidden');
  });
});
