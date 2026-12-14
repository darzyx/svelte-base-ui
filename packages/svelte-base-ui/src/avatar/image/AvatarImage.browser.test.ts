import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import AvatarImageUpstreamHost from './__fixtures__/AvatarImageUpstreamHost.svelte';

const TRANSPARENT_IMAGE_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function mockImageLoading({ completeOnSet = false, naturalWidth = 100 } = {}) {
  const OriginalImage = window.Image;
  const images: any[] = [];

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
    images.push(obj);
    return obj;
  } as unknown as typeof window.Image;

  return {
    images,
    restore() {
      window.Image = OriginalImage;
    },
  };
}

function injectStyle(css: string): () => void {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return () => styleEl.remove();
}

describe('<Avatar.Image /> (browser)', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    for (const fn of cleanups.splice(0)) {
      fn();
    }
  });

  describe('prop: keepMounted', () => {
    it('loads the image without a detached preload', async () => {
      const OriginalImage = window.Image;
      const constructed: unknown[] = [];
      class TrackedImage extends OriginalImage {
        constructor(...args: []) {
          super(...args);
          constructed.push(this);
        }
      }
      window.Image = TrackedImage as typeof window.Image;
      cleanups.push(() => {
        window.Image = OriginalImage;
      });

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-basic',
        src: TRANSPARENT_IMAGE_DATA_URI,
        alt: 'Jane Doe',
      });

      await expect.poll(() => screen.getByText('JD').query()).toBe(null);
      await expect
        .element(screen.getByTestId('image'))
        .toHaveAttribute('src', TRANSPARENT_IMAGE_DATA_URI);
      expect(constructed.length).toBe(0);
    });

    it('reports an error when there is no source', async () => {
      const onLoadingStatusChange = vi.fn();

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-no-src',
        onLoadingStatusChange,
      });

      await expect
        .poll(() => onLoadingStatusChange.mock.calls.map(([status]) => status))
        .toEqual(['error']);
      await expect.element(screen.getByText('JD')).toBeVisible();
    });

    it('preserves loaded status when the render element changes', async () => {
      const onLoadingStatusChange = vi.fn();

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-render-class',
        src: TRANSPARENT_IMAGE_DATA_URI,
        className: 'initial',
        onLoadingStatusChange,
      });

      await expect.poll(() => screen.getByText('JD').query()).toBe(null);
      onLoadingStatusChange.mockClear();

      await screen.rerender({
        scenario: 'keep-mounted-render-class',
        src: TRANSPARENT_IMAGE_DATA_URI,
        className: 'updated',
        onLoadingStatusChange,
      });

      await expect.element(screen.getByTestId('image')).toHaveClass('updated');
      expect(onLoadingStatusChange).not.toHaveBeenCalled();
    });

    it('keeps the status reported by an element that does not forward a ref', async () => {
      const onLoadingStatusChange = vi.fn();

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-detached-ref',
        src: TRANSPARENT_IMAGE_DATA_URI,
        className: 'initial',
        onLoadingStatusChange,
      });

      await expect.poll(() => screen.getByText('JD').query()).toBe(null);

      await screen.rerender({
        scenario: 'keep-mounted-detached-ref',
        src: TRANSPARENT_IMAGE_DATA_URI,
        className: 'updated',
        onLoadingStatusChange,
      });

      expect(screen.getByText('JD').query()).toBe(null);
      expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(['loaded']);
    });

    it('resets the status when the source changes to an unloaded one', async () => {
      const onLoadingStatusChange = vi.fn();

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-src-change',
        src: TRANSPARENT_IMAGE_DATA_URI,
        onLoadingStatusChange,
      });

      await expect.poll(() => screen.getByText('JD').query()).toBe(null);

      await screen.rerender({
        scenario: 'keep-mounted-src-change',
        src: '/missing-avatar.png',
        onLoadingStatusChange,
      });

      await expect.element(screen.getByTestId('image')).toHaveAttribute('data-error');
      const statuses = onLoadingStatusChange.mock.calls.map(([status]) => status);
      expect(statuses[0]).toBe('loaded');
      expect(statuses.at(-1)).toBe('error');
      expect(statuses).toContain('loading');
    });
  });

  describe('animations', () => {
    it('triggers enter animation via data-starting-style when mounting', async () => {
      const imgMock = mockImageLoading({ completeOnSet: true });
      cleanups.push(imgMock.restore);

      cleanups.push(
        injectStyle(`
          .animation-test-image {
            display: block;
            width: 24px;
            height: 24px;
            transition: opacity 20ms;
          }
          .animation-test-image[data-starting-style],
          .animation-test-image[data-ending-style] {
            opacity: 0;
          }
        `),
      );

      let transitionFinished = false;
      const getAnimations = vi.fn((): Animation[] => []);

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'anim-enter',
        onTransitionEnd: () => {
          transitionFinished = true;
        },
        onImageRef: (el: HTMLImageElement | null) => {
          if (el) {
            el.getAnimations = getAnimations;
          }
        },
      });

      expect(screen.getByTestId('image').query()).toBe(null);

      await userEvent.click(screen.getByText('Show image'));

      await expect.poll(() => transitionFinished).toBe(true);
      expect(screen.getByTestId('image').query()).not.toBe(null);
      expect(getAnimations).not.toHaveBeenCalled();
    });

    it('applies data-ending-style before unmount', async () => {
      const imgMock = mockImageLoading({ completeOnSet: true });
      cleanups.push(imgMock.restore);

      cleanups.push(
        injectStyle(`
          @keyframes avatar-test-anim {
            to {
              opacity: 0;
            }
          }
          .animation-test-image[data-ending-style] {
            animation: avatar-test-anim 30ms;
          }
        `),
      );

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'anim-exit',
      });

      expect(screen.getByTestId('image').query()).not.toBe(null);

      (screen.getByText('Hide image').element() as HTMLElement).click();
      flushSync();

      await expect.element(screen.getByTestId('image')).toHaveAttribute('data-ending-style');

      await expect.poll(() => screen.getByTestId('image').query()).toBe(null);
    });

    it('does not apply the not-loaded state attributes without keepMounted', async () => {
      const imgMock = mockImageLoading({ completeOnSet: true });
      cleanups.push(imgMock.restore);

      cleanups.push(
        injectStyle(`
          @keyframes avatar-test-anim-long {
            to {
              opacity: 0;
            }
          }
          .animation-test-image[data-ending-style] {
            animation: avatar-test-anim-long 200ms;
          }
        `),
      );

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'anim-exit-long',
      });

      await userEvent.click(screen.getByText('Hide image'));

      await expect.element(screen.getByTestId('image')).toHaveAttribute('data-ending-style');
      await expect.element(screen.getByTestId('image')).not.toHaveAttribute('data-error');
      await expect.element(screen.getByTestId('image')).not.toHaveAttribute('data-loading');
    });

    it('does not apply data-ending-style with keepMounted', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes avatar-test-anim-km {
            to {
              opacity: 0;
            }
          }
          .animation-test-image[data-ending-style] {
            animation: avatar-test-anim-km 1ms;
          }
        `),
      );

      const screen = await render(AvatarImageUpstreamHost, {
        scenario: 'anim-keep-mounted',
        src: TRANSPARENT_IMAGE_DATA_URI,
      });

      await expect.element(screen.getByTestId('image')).not.toHaveAttribute('data-loading');

      await screen.rerender({
        scenario: 'anim-keep-mounted',
        src: '/missing-avatar.png',
      });

      await expect.element(screen.getByTestId('image')).not.toHaveAttribute('data-ending-style');
    });
  });
});
