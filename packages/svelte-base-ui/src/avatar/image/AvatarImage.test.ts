import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, hydrate, unmount } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { Avatar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import AvatarImageUpstreamHost from './__fixtures__/AvatarImageUpstreamHost.svelte';

type MockImage = {
  complete: boolean;
  naturalWidth: number;
  onload: (() => void) | null;
  onerror: (() => void) | null;
  referrerPolicy: string;
  crossOrigin: string | null;
  sizes: string;
  src: string;
  srcset: string;
};

const TRANSPARENT_IMAGE_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function mockImageLoading({ completeOnSet = false, naturalWidth = 100 } = {}) {
  const OriginalImage = window.Image;
  const images: MockImage[] = [];

  window.Image = function MockImage() {
    let srcValue = '';
    let srcSetValue = '';
    const obj: MockImage = {
      complete: false,
      naturalWidth: 0,
      onload: null,
      onerror: null,
      referrerPolicy: '',
      crossOrigin: null,
      sizes: '',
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
      get srcset() {
        return srcSetValue;
      },
      set srcset(value: string) {
        srcSetValue = value;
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

let ssrServerPromise: Promise<ViteDevServer> | null = null;
function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-avatar-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
      ),
      configFile: false,
      appType: 'custom',
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, hmr: false },
      optimizeDeps: { noDiscovery: true },
      ssr: { external: true, optimizeDeps: { noDiscovery: true } },
      plugins: [svelte({ compilerOptions: { hmr: false } })],
    });
  }
  return ssrServerPromise;
}

describe('<Avatar.Image />', () => {
  let restoreImage: () => void;

  function installImageMock(options?: Parameters<typeof mockImageLoading>[0]) {
    restoreImage();
    const imageMock = mockImageLoading(options);
    restoreImage = imageMock.restore;
    return imageMock;
  }

  beforeEach(() => {
    restoreImage = mockImageLoading({ completeOnSet: true }).restore;
  });

  afterEach(() => {
    restoreImage();
  });

  describeConformance(Avatar.Image, () => ({
    wrapper: Avatar.Root,
    componentProps: { src: 'test.png' },
    refInstanceof: window.HTMLImageElement,
    skipHydration: true,
  }));

  it('passes native image props to the rendered image', () => {
    render(AvatarImageUpstreamHost, { scenario: 'native-props' });

    const image = screen.getByTestId('image');
    expect(image).toHaveAttribute('crossorigin', 'anonymous');
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(image).toHaveAttribute('sizes', '48px');
    expect(image).toHaveAttribute('srcset', 'avatar.png 1x, avatar@2x.png 2x');
  });

  it('shows the image when only srcSet is provided', () => {
    render(AvatarImageUpstreamHost, { scenario: 'srcset-only' });

    expect(screen.getByTestId('image')).toHaveAttribute('srcset', 'avatar.png 1x');
    expect(screen.queryByText('JD')).toBe(null);
  });

  it('passes responsive image props to the loading probe', () => {
    const imageMock = installImageMock();

    render(AvatarImageUpstreamHost, { scenario: 'responsive-probe' });

    expect(imageMock.images[0].sizes).toBe('48px');
    expect(imageMock.images[0].srcset).toBe('avatar.png 1x, avatar@2x.png 2x');
    expect(imageMock.images[0].src).toBe('fallback.png');
  });

  describe('prop: onLoadingStatusChange', () => {
    it('fires when the image loads', async () => {
      const imageMock = installImageMock();
      const onLoadingStatusChange = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'status-change',
        onLoadingStatusChange,
      });

      await waitFor(() => {
        expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
      });

      imageMock.images.at(-1)?.onload?.();
      flushSync();

      await waitFor(() => {
        expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
          'loading',
          'loaded',
        ]);
      });
    });

    it('fires when the image errors', async () => {
      const imageMock = installImageMock();
      const onLoadingStatusChange = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'status-change',
        onLoadingStatusChange,
      });

      await waitFor(() => {
        expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
      });

      imageMock.images.at(-1)?.onerror?.();
      flushSync();

      await waitFor(() => {
        expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
          'loading',
          'error',
        ]);
      });
    });

    it('fires for cached image errors without emitting idle', async () => {
      installImageMock({ completeOnSet: true, naturalWidth: 0 });
      const onLoadingStatusChange = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'status-change',
        onLoadingStatusChange,
      });

      await waitFor(() => {
        expect(onLoadingStatusChange).toHaveBeenCalledWith('error');
      });

      expect(onLoadingStatusChange).not.toHaveBeenCalledWith('idle');
    });
  });

  describe('prop: keepMounted', () => {
    it('mounts the image while loading without preloading it', () => {
      const imageMock = installImageMock();

      render(AvatarImageUpstreamHost, { scenario: 'keep-mounted-basic' });

      expect(screen.getByTestId('image')).toHaveAttribute('src', 'avatar.png');
      expect(screen.getByText('JD')).not.toBe(null);
      expect(imageMock.images.length).toBe(0);
    });

    it('derives the status from the rendered element load event', async () => {
      const onLoadingStatusChange = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-basic',
        onLoadingStatusChange,
      });

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.queryByText('JD')).toBe(null);
      });
      expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
        'loading',
        'loaded',
      ]);
    });

    it('keeps the image mounted when it fails to load', async () => {
      const onLoadingStatusChange = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-basic',
        onLoadingStatusChange,
      });

      await fireEvent.error(screen.getByTestId('image'));

      await waitFor(() => {
        expect(onLoadingStatusChange).toHaveBeenCalledWith('error');
      });
      expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
        'loading',
        'error',
      ]);
      expect(screen.getByTestId('image')).not.toBe(null);
      expect(screen.getByText('JD')).not.toBe(null);
    });

    it('calls the user onError handler', async () => {
      const onError = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-events',
        onerror: onError,
      });

      await fireEvent.error(screen.getByTestId('image'));

      await waitFor(() => {
        expect(onError).toHaveBeenCalledTimes(1);
      });
      expect(screen.getByText('JD')).not.toBe(null);
    });

    it('calls the user onLoad handler', async () => {
      const onLoad = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-events',
        onload: onLoad,
      });

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(onLoad).toHaveBeenCalledTimes(1);
      });
      await waitFor(() => {
        expect(screen.queryByText('JD')).toBe(null);
      });
    });

    it('lets a user handler prevent the status update', async () => {
      const onLoadingStatusChange = vi.fn();

      render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-prevent',
        onLoadingStatusChange,
      });

      await fireEvent.load(screen.getByTestId('image'));

      expect(screen.getByTestId('image')).toHaveAttribute('data-loading');
      expect(screen.getByText('JD')).not.toBe(null);
      expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(['loading']);
    });

    it('resets the status when a rendered image changes source', async () => {
      const onLoadingStatusChange = vi.fn();

      const { rerender } = render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-render-src',
        src: 'avatar-1.png',
        onLoadingStatusChange,
      });

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.queryByText('JD')).toBe(null);
      });
      onLoadingStatusChange.mockClear();

      await rerender({
        scenario: 'keep-mounted-render-src',
        src: 'avatar-2.png',
        onLoadingStatusChange,
      });

      await waitFor(() => {
        expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
      });
      expect(screen.getByText('JD')).not.toBe(null);

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.queryByText('JD')).toBe(null);
      });
      expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
        'loading',
        'loaded',
      ]);
    });

    it('resets the status when the src prop changes', async () => {
      const onLoadingStatusChange = vi.fn();

      const { rerender } = render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-src-change',
        src: 'avatar-1.png',
        onLoadingStatusChange,
      });

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.queryByText('JD')).toBe(null);
      });
      onLoadingStatusChange.mockClear();

      await rerender({
        scenario: 'keep-mounted-src-change',
        src: 'avatar-2.png',
        onLoadingStatusChange,
      });

      await waitFor(() => {
        expect(onLoadingStatusChange).toHaveBeenCalledWith('loading');
      });
      expect(screen.getByText('JD')).not.toBe(null);
    });

    it('hides the image from assistive technology until it loads', async () => {
      render(AvatarImageUpstreamHost, { scenario: 'keep-mounted-alt' });

      expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryByRole('img')).toBe(null);

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.getByTestId('image')).not.toHaveAttribute('aria-hidden');
      });
      expect(screen.getByRole('img', { name: 'Jane Doe' })).not.toBe(null);
    });

    it('keeps the image hidden from assistive technology after an error', async () => {
      render(AvatarImageUpstreamHost, { scenario: 'keep-mounted-alt' });

      await fireEvent.error(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.getByTestId('image')).toHaveAttribute('data-error');
      });
      expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByText('JD')).not.toBe(null);
    });

    it('hides the image from assistive technology again when the source changes', async () => {
      const { rerender } = render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-alt',
        src: 'avatar-1.png',
      });

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.getByTestId('image')).not.toHaveAttribute('aria-hidden');
      });

      await rerender({
        scenario: 'keep-mounted-alt',
        src: 'avatar-2.png',
      });

      await waitFor(() => {
        expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'true');
      });
    });

    it('preserves an explicitly provided aria-hidden value', async () => {
      render(AvatarImageUpstreamHost, { scenario: 'keep-mounted-aria-hidden-false' });

      expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'false');

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.queryByText('JD')).toBe(null);
      });
      expect(screen.getByTestId('image')).toHaveAttribute('aria-hidden', 'false');
    });

    it('marks the not-loaded states with data attributes', async () => {
      render(AvatarImageUpstreamHost, { scenario: 'keep-mounted-basic' });

      expect(screen.getByTestId('image')).toHaveAttribute('data-loading');

      await fireEvent.load(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.getByTestId('image')).not.toHaveAttribute('data-loading');
      });
      expect(screen.getByTestId('image')).not.toHaveAttribute('data-error');

      await fireEvent.error(screen.getByTestId('image'));

      await waitFor(() => {
        expect(screen.getByTestId('image')).toHaveAttribute('data-error');
      });
    });

    it('does not override source props in a render callback', () => {
      render(AvatarImageUpstreamHost, { scenario: 'keep-mounted-render-source-props' });

      const image = screen.getByTestId('image');
      expect(image).toHaveAttribute('sizes', '48px');
      expect(image).toHaveAttribute('src', 'avatar.png');
      expect(image).toHaveAttribute('srcset', 'avatar.png 1x');
    });

    it('applies the source props after the ones configuring the request', () => {
      let keys: string[] = [];

      render(AvatarImageUpstreamHost, {
        scenario: 'keep-mounted-prop-order',
        onKeys: (k: string[]) => {
          keys = k;
        },
      });

      expect(keys.indexOf('src')).toBeGreaterThan(keys.indexOf('loading'));
      expect(keys.indexOf('src')).toBeGreaterThan(keys.indexOf('sizes'));
      expect(keys.indexOf('src')).toBeGreaterThan(keys.indexOf('srcset'));
    });

    it('renders the image in the server HTML and resolves cached images on hydration', async () => {
      const filename = getSvelteComponentFilename(AvatarImageUpstreamHost)!;
      const server = await getSsrServer();
      const [{ render: ssrRender }, ssrMod] = await Promise.all([
        server.ssrLoadModule('svelte/server'),
        server.ssrLoadModule(filename),
      ]);

      const props = {
        scenario: 'keep-mounted-ssr' as const,
        src: TRANSPARENT_IMAGE_DATA_URI,
        alt: 'Jane Doe',
      };
      const rendered = ssrRender(ssrMod.default, { props });
      const container = document.createElement('div');
      container.innerHTML = rendered.body;
      document.body.appendChild(container);

      const ssrImg = container.querySelector('[data-testid="image"]') as HTMLImageElement;
      expect(ssrImg).toHaveAttribute('src', TRANSPARENT_IMAGE_DATA_URI);
      expect(ssrImg).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryByRole('img')).toBe(null);
      expect(screen.getByText('JD')).toBeVisible();

      // Simulate browser finishing decode of the cached SSR image before hydration
      Object.defineProperty(ssrImg, 'complete', { value: true, configurable: true });
      Object.defineProperty(ssrImg, 'naturalWidth', { value: 1, configurable: true });

      const instance = hydrate(AvatarImageUpstreamHost, { target: container, props });
      flushSync();
      try {
        expect(screen.getByRole('img', { name: 'Jane Doe' })).toHaveAttribute(
          'src',
          TRANSPARENT_IMAGE_DATA_URI,
        );
        expect(screen.getByTestId('image')).not.toHaveAttribute('aria-hidden');
        expect(screen.queryByText('JD')).toBe(null);
      } finally {
        void unmount(instance);
        container.remove();
      }
    });

    it('does not replay the enter animation for a cached image on hydration', async () => {
      const filename = getSvelteComponentFilename(AvatarImageUpstreamHost)!;
      const server = await getSsrServer();
      const [{ render: ssrRender }, ssrMod] = await Promise.all([
        server.ssrLoadModule('svelte/server'),
        server.ssrLoadModule(filename),
      ]);

      const props = {
        scenario: 'keep-mounted-ssr' as const,
        src: TRANSPARENT_IMAGE_DATA_URI,
        alt: '',
      };
      const rendered = ssrRender(ssrMod.default, { props });
      const container = document.createElement('div');
      container.innerHTML = rendered.body;
      document.body.appendChild(container);

      const ssrImg = container.querySelector('[data-testid="image"]') as HTMLImageElement;
      Object.defineProperty(ssrImg, 'complete', { value: true, configurable: true });
      Object.defineProperty(ssrImg, 'naturalWidth', { value: 1, configurable: true });

      const instance = hydrate(AvatarImageUpstreamHost, { target: container, props });
      flushSync();
      try {
        expect(screen.getByTestId('image')).not.toHaveAttribute('data-starting-style');
      } finally {
        void unmount(instance);
        container.remove();
      }
    });
  });

  describe('cached images', () => {
    it('does not flash fallback for a cached image during SSR hydration', async () => {
      const filename = getSvelteComponentFilename(AvatarImageUpstreamHost)!;
      const server = await getSsrServer();
      const [{ render: ssrRender }, ssrMod] = await Promise.all([
        server.ssrLoadModule('svelte/server'),
        server.ssrLoadModule(filename),
      ]);

      const props = {
        scenario: 'cached-ssr' as const,
        src: TRANSPARENT_IMAGE_DATA_URI,
        alt: 'Jane Doe',
      };
      const rendered = ssrRender(ssrMod.default, { props });
      const container = document.createElement('div');
      container.innerHTML = rendered.body;
      document.body.appendChild(container);

      expect(screen.getByText('JD')).toBeVisible();
      expect(screen.queryByRole('img')).toBe(null);

      const instance = hydrate(AvatarImageUpstreamHost, { target: container, props });
      try {
        expect(screen.getByRole('img')).toHaveAttribute('src', TRANSPARENT_IMAGE_DATA_URI);
        expect(screen.queryByText('JD')).toBe(null);
      } finally {
        void unmount(instance);
        container.remove();
      }
    });
  });

  it('shows the image immediately for a cached src', () => {
    render(AvatarImageUpstreamHost, { scenario: 'cached-src' });

    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://example.com/cached-avatar.png');
    expect(screen.queryByText('JD')).toBe(null);
  });
});
