import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Avatar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import AvatarFallbackUpstreamHost from './__fixtures__/AvatarFallbackUpstreamHost.svelte';

function mockImageLoading({ completeOnSet = false, naturalWidth = 100 } = {}) {
  const OriginalImage = window.Image;

  window.Image = function MockImage() {
    let srcValue = '';
    const obj: any = {
      complete: false,
      naturalWidth: 0,
      onload: null,
      onerror: null,
      referrerPolicy: '',
      crossOrigin: null,
      sizes: '',
      srcset: '',
      get src() {
        return srcValue;
      },
      set src(value: string) {
        srcValue = value;
        if (completeOnSet) {
          obj.complete = true;
          obj.naturalWidth = naturalWidth;
        }
      },
    };
    return obj;
  } as unknown as typeof window.Image;

  return {
    restore() {
      window.Image = OriginalImage;
    },
  };
}

describe('<Avatar.Fallback />', () => {
  let restoreImage: () => void;

  function installImageMock(options?: Parameters<typeof mockImageLoading>[0]) {
    restoreImage();
    const mock = mockImageLoading(options);
    restoreImage = mock.restore;
    return mock;
  }

  beforeEach(() => {
    restoreImage = mockImageLoading({ completeOnSet: false }).restore;
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreImage();
  });

  describeConformance(Avatar.Fallback, () => ({
    wrapper: Avatar.Root,
    refInstanceof: window.HTMLSpanElement,
  }));

  it('should not render the children if the image loaded', async () => {
    installImageMock({ completeOnSet: true, naturalWidth: 100 });

    render(AvatarFallbackUpstreamHost, { scenario: 'basic-loaded' });

    await waitFor(() => {
      expect(screen.queryByTestId('fallback')).toBe(null);
    });
  });

  it('should render the fallback if the image fails to load', async () => {
    installImageMock({ completeOnSet: true, naturalWidth: 0 });

    render(AvatarFallbackUpstreamHost, { scenario: 'basic-error' });

    await waitFor(() => {
      expect(screen.queryByText('AC')).not.toBe(null);
    });
  });

  it('shows the fallback when a loaded image is unmounted', async () => {
    installImageMock({ completeOnSet: true, naturalWidth: 100 });
    const user = userEvent.setup();

    render(AvatarFallbackUpstreamHost, { scenario: 'unmount-image' });

    await waitFor(() => {
      expect(screen.queryByTestId('fallback')).toBe(null);
    });
    expect(screen.getByTestId('image')).not.toBe(null);

    await user.click(screen.getByText('Hide image'));

    await waitFor(() => {
      expect(screen.getByTestId('fallback')).not.toBe(null);
    });
    expect(screen.queryByTestId('image')).toBe(null);
  });

  describe('prop: delay', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('shows the fallback when the delay has elapsed', () => {
      render(AvatarFallbackUpstreamHost, { scenario: 'delay', delay: 100 });

      expect(screen.queryByText('AC')).toBe(null);

      vi.advanceTimersByTime(100);
      flushSync();

      expect(screen.queryByText('AC')).not.toBe(null);
    });

    it('shows the fallback immediately when delay is 0', () => {
      render(AvatarFallbackUpstreamHost, { scenario: 'delay', delay: 0 });

      expect(screen.queryByText('AC')).not.toBe(null);
    });

    it('shows the fallback when delay changes to 0', async () => {
      const { rerender } = render(AvatarFallbackUpstreamHost, {
        scenario: 'delay',
        delay: 100,
      });

      expect(screen.queryByText('AC')).toBe(null);

      await rerender({ scenario: 'delay', delay: 0 });

      expect(screen.queryByText('AC')).not.toBe(null);
    });

    it('keeps the fallback visible when delay changes from undefined to a number', async () => {
      const { rerender } = render(AvatarFallbackUpstreamHost, {
        scenario: 'delay',
      });

      expect(screen.queryByText('AC')).not.toBe(null);

      await rerender({ scenario: 'delay', delay: 100 });

      expect(screen.queryByText('AC')).not.toBe(null);
    });

    it('keeps the fallback visible across a number -> undefined -> number delay change', async () => {
      const { rerender } = render(AvatarFallbackUpstreamHost, {
        scenario: 'delay',
        delay: 100,
      });

      expect(screen.queryByText('AC')).toBe(null);

      await rerender({ scenario: 'delay', delay: undefined });
      expect(screen.queryByText('AC')).not.toBe(null);

      await rerender({ scenario: 'delay', delay: 100 });
      expect(screen.queryByText('AC')).not.toBe(null);
    });
  });

  it('keeps fallback mounted and image unmounted while the image is loading', async () => {
    installImageMock({ completeOnSet: false });
    const user = userEvent.setup();

    render(AvatarFallbackUpstreamHost, { scenario: 'loading-state' });

    expect(screen.queryByTestId('image')).toBe(null);
    expect(screen.getByTestId('fallback')).not.toBe(null);

    await user.click(screen.getByText('Show image'));

    expect(screen.queryByTestId('image')).toBe(null);
    expect(screen.getByTestId('fallback')).not.toBe(null);
  });
});
