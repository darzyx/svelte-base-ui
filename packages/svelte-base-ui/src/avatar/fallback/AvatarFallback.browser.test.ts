import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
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

describe('<Avatar.Fallback /> (browser)', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    for (const fn of cleanups.splice(0)) {
      fn();
    }
  });

  describe('regression', () => {
    it('keeps only one of image or fallback mounted when switching to image', async () => {
      const imgMock = mockImageLoading({ completeOnSet: true, naturalWidth: 100 });
      cleanups.push(imgMock.restore);

      const styleEl = document.createElement('style');
      styleEl.textContent = `
        @keyframes fallback-test-exit {
          to {
            opacity: 0;
          }
        }
        .animation-test-fallback[data-ending-style] {
          animation: fallback-test-exit 2s;
        }
      `;
      document.head.appendChild(styleEl);
      cleanups.push(() => styleEl.remove());

      const screen = await render(AvatarFallbackUpstreamHost, {
        scenario: 'regression-switch',
      });

      expect(screen.getByTestId('image').query()).toBe(null);
      expect(screen.getByTestId('fallback').query()).not.toBe(null);

      await userEvent.click(screen.getByText('Show image'));

      await expect.poll(() => screen.getByTestId('fallback').query()).toBe(null);
      expect(screen.getByTestId('image').query()).not.toBe(null);
    });
  });
});
