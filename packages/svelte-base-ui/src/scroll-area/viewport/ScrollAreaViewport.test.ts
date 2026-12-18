import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { ScrollArea } from '../index.js';
import { SCROLL_TIMEOUT } from '../constants.js';
import ConformanceHost from '../../test/__fixtures__/ConformanceHost.svelte';
import { renderAndHydrate } from '../../test/hydrate.js';
import ScrollAreaViewportHost from './__fixtures__/ScrollAreaViewportHost.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('<ScrollArea.Viewport />', () => {
  // Runs all 8 Base UI conformance checks; ScrollArea.Viewport always attaches
  // its built-in `base-ui-disable-scrollbar` class, which causes the shared
  // `describeConformance` exact-string assertion (`toBe('user-cls snippet-cls')`)
  // to fail until `src/test/describeConformance.ts:207` tolerates built-in classes.
  describe('Base UI conformance', () => {
    const baseOpts = {
      component: ScrollArea.Viewport,
      wrapper: ScrollAreaViewportHost,
      wrapperProps: { mode: 'wrapper' },
    };

    it('forwards arbitrary HTML attributes to the rendered element', () => {
      const { getByTestId } = render(ConformanceHost, {
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target', 'data-custom-attr': 'hello' },
      });
      expect(getByTestId('conformance-target')).toHaveAttribute('data-custom-attr', 'hello');
    });

    it('binds ref to the expected DOM element instance', () => {
      let capturedRef: HTMLElement | null = null;
      const { getByTestId } = render(ConformanceHost, {
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target' },
        onRef: (el: HTMLElement | null) => {
          capturedRef = el;
        },
      });
      const el = getByTestId('conformance-target');
      expect(capturedRef).toBe(el);
      expect(capturedRef).toBeInstanceOf(HTMLDivElement);
    });

    it('supports class as string, ClassValue array/object, and state callback', () => {
      const r0 = render(ConformanceHost, {
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target', class: 'plain-class' },
      });
      expect(r0.getByTestId('conformance-target')).toHaveClass('plain-class');
      r0.unmount();

      const r1 = render(ConformanceHost, {
        ...baseOpts,
        componentProps: {
          'data-testid': 'conformance-target',
          class: ['alpha', { beta: true, gamma: false }],
        },
      });
      expect(r1.getByTestId('conformance-target')).toHaveClass('alpha', 'beta');
      expect(r1.getByTestId('conformance-target')).not.toHaveClass('gamma');
      r1.unmount();

      let receivedState: unknown;
      const r2 = render(ConformanceHost, {
        ...baseOpts,
        componentProps: {
          'data-testid': 'conformance-target',
          class: (state: any) => {
            receivedState = state;
            return 'from-fn';
          },
        },
      });
      expect(r2.getByTestId('conformance-target')).toHaveClass('from-fn');
      expect(receivedState).toBeTypeOf('object');
    });

    it('supports style as string, object, and state callback', () => {
      const r0 = render(ConformanceHost, {
        ...baseOpts,
        componentProps: {
          'data-testid': 'conformance-target',
          style: 'background-color: rgb(0, 128, 0); font-weight: 700',
        },
      });
      const el0 = r0.getByTestId('conformance-target');
      expect(el0.style.backgroundColor).toBe('rgb(0, 128, 0)');
      expect(el0.style.fontWeight).toBe('700');
      r0.unmount();

      const r1 = render(ConformanceHost, {
        ...baseOpts,
        componentProps: {
          'data-testid': 'conformance-target',
          style: { color: 'rgb(255, 0, 0)', zIndex: 5 },
        },
      });
      const el1 = r1.getByTestId('conformance-target');
      expect(el1.style.color).toBe('rgb(255, 0, 0)');
      expect(el1.style.zIndex).toBe('5');
      r1.unmount();

      const r2 = render(ConformanceHost, {
        ...baseOpts,
        componentProps: {
          'data-testid': 'conformance-target',
          style: () => ({ opacity: 0.5 }),
        },
      });
      expect(r2.getByTestId('conformance-target').style.opacity).toBe('0.5');
    });

    it('supports custom rendering via the render snippet with ref, props, and class order', () => {
      let capturedRef: HTMLElement | null = null;
      let capturedState: unknown;
      const { getByTestId } = render(ConformanceHost, {
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target', class: 'user-cls' },
        useRenderSnippet: true,
        renderTag: 'span',
        snippetClass: 'snippet-cls',
        onRef: (el: HTMLElement | null) => {
          capturedRef = el;
        },
        onState: (s: unknown) => {
          capturedState = s;
        },
      });
      const el = getByTestId('conformance-target');
      expect(el).toHaveAttribute('data-custom-render', '');
      expect(el.className).toBe('user-cls base-ui-disable-scrollbar snippet-cls');
      expect(capturedRef).toBe(el);
      expect(capturedState).toBeTypeOf('object');
    });

    it('forwards user attachments and keeps them stable across prop updates', async () => {
      const onAttach = vi.fn();
      const onDetach = vi.fn();
      const userAttachment = (node: HTMLElement) => {
        onAttach(node);
        return () => {
          onDetach(node);
        };
      };
      const { getByTestId, rerender, unmount } = render(ConformanceHost, {
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target', 'data-tick': '1' },
        userAttachment,
      });
      const el = getByTestId('conformance-target');
      expect(onAttach).toHaveBeenCalledTimes(1);
      expect(onAttach).toHaveBeenCalledWith(el);
      expect(onDetach).toHaveBeenCalledTimes(0);

      await rerender({
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target', 'data-tick': '2' },
        userAttachment,
      });
      expect(el).toHaveAttribute('data-tick', '2');
      expect(onAttach).toHaveBeenCalledTimes(1);
      expect(onDetach).toHaveBeenCalledTimes(0);

      unmount();
      expect(onDetach).toHaveBeenCalledTimes(1);
    });

    it('merges user DOM event handlers and exposes preventBaseUIHandler()', () => {
      let hasPreventFn = false;
      const onClick = vi.fn((event: any) => {
        hasPreventFn = typeof event.preventBaseUIHandler === 'function';
      });
      const { getByTestId } = render(ConformanceHost, {
        ...baseOpts,
        componentProps: { 'data-testid': 'conformance-target', onclick: onClick },
      });
      fireEvent.click(getByTestId('conformance-target'));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(hasPreventFn).toBe(true);
    });

    it('hydrates from real SSR markup without warnings, errors, or duplicate IDs', async () => {
      const result = await renderAndHydrate({
        component: ConformanceHost,
        props: {
          ...baseOpts,
          componentProps: { 'data-testid': 'conformance-target' },
        },
      });
      try {
        expect(result.container.querySelector('[data-testid="conformance-target"]')).not.toBeNull();
      } finally {
        result.cleanup();
      }
    });
  });

  it('registers its CSS properties before layout effects in the same commit run', async () => {
    const registerProperty = vi.fn();
    vi.stubGlobal('CSS', { registerProperty });
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });

    vi.resetModules();
    const [
      { render: freshRender, cleanup: freshCleanup },
      { ScrollArea: FreshScrollArea },
      hostMod,
    ] = await Promise.all([
      import('@testing-library/svelte'),
      import('../index.js'),
      import('./__fixtures__/ScrollAreaRegisterPropertyHost.svelte'),
    ]);
    onTestFinished(() => {
      freshCleanup();
    });

    let registeredBeforeLayoutEffects: number | undefined;
    freshRender(hostMod.default, {
      Root: FreshScrollArea.Root,
      Viewport: FreshScrollArea.Viewport,
      onLayoutEffect: () => {
        registeredBeforeLayoutEffects ??= registerProperty.mock.calls.length;
      },
    });

    expect(registeredBeforeLayoutEffects).toBe(4);
  });

  it('only hides scrollbars with ::-webkit-scrollbar where scrollbar-width is unsupported', () => {
    render(ScrollAreaViewportHost, { mode: 'focusable' });

    const gatedRule =
      '@supports not (scrollbar-width:none){.base-ui-disable-scrollbar::-webkit-scrollbar{display:none}}';
    const styles = Array.from(
      document.querySelectorAll('style'),
      (element) => element.textContent,
    ).join('');

    expect(screen.getByTestId('viewport')).toHaveClass('base-ui-disable-scrollbar');
    expect(styles).toContain(`.base-ui-disable-scrollbar{scrollbar-width:none}${gatedRule}`);
    expect(styles.split(gatedRule).join('')).not.toContain('::-webkit-scrollbar');
  });

  it('does not use a presentational role on the focusable viewport', () => {
    render(ScrollAreaViewportHost, { mode: 'focusable' });

    const viewport = screen.getByTestId('viewport');

    expect(viewport).not.toHaveAttribute('role', 'presentation');
    expect(viewport).toHaveAttribute('tabindex', '0');
  });

  it('handles a user scroll callback unmounting the viewport', () => {
    render(ScrollAreaViewportHost, { mode: 'unmount-on-scroll' });

    expect(() => fireEvent.scroll(screen.getByTestId('viewport'))).not.toThrow();
    expect(screen.queryByTestId('viewport')).toBe(null);
  });

  describe('data-scrolling attribute', () => {
    it('adds [data-scrolling] attribute when viewport is scrolled', async () => {
      vi.useFakeTimers();

      render(ScrollAreaViewportHost, { mode: 'scrolling' });

      const viewport = screen.getByTestId('viewport');

      expect(viewport).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      expect(viewport).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(viewport).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, { target: { scrollLeft: 1 } });

      expect(viewport).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(viewport).not.toHaveAttribute('data-scrolling');
    });

    it('ignores data-scrolling during programmatic scroll', async () => {
      vi.useFakeTimers();

      render(ScrollAreaViewportHost, { mode: 'programmatic-scroll' });

      const viewport = screen.getByTestId('viewport');

      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      expect(viewport).not.toHaveAttribute('data-scrolling');
    });

    it('adds [data-scrolling] in touch modality even when the gesture delivers no events', async () => {
      vi.useFakeTimers();

      render(ScrollAreaViewportHost, { mode: 'scrolling' });

      const viewport = screen.getByTestId('viewport');

      await fireEvent.pointerDown(viewport, { pointerType: 'touch' });

      await vi.advanceTimersByTimeAsync(200);
      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      expect(viewport).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(viewport).not.toHaveAttribute('data-scrolling');
    });

    it('keeps ignoring programmatic scrolls in mouse modality', async () => {
      vi.useFakeTimers();

      render(ScrollAreaViewportHost, { mode: 'scrolling' });

      const viewport = screen.getByTestId('viewport');

      await fireEvent.pointerDown(viewport, { pointerType: 'mouse' });

      await vi.advanceTimersByTimeAsync(200);
      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(viewport).not.toHaveAttribute('data-scrolling');
    });

    it('restores programmatic scroll suppression after modality flips back to mouse', async () => {
      vi.useFakeTimers();

      render(ScrollAreaViewportHost, { mode: 'scrolling' });

      const root = screen.getByTestId('root');
      const viewport = screen.getByTestId('viewport');

      await fireEvent.pointerDown(viewport, { pointerType: 'touch' });
      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      expect(viewport).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT);

      expect(viewport).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerMove(root, { pointerType: 'mouse' });
      await fireEvent.scroll(viewport, { target: { scrollTop: 2 } });

      expect(viewport).not.toHaveAttribute('data-scrolling');
    });

    it('removes [data-scrolling] after timeout', async () => {
      vi.useFakeTimers();

      render(ScrollAreaViewportHost, { mode: 'scrolling' });

      const viewport = screen.getByTestId('viewport');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, { target: { scrollTop: 1 } });

      expect(viewport).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT - 1);

      expect(viewport).toHaveAttribute('data-scrolling', '');

      await vi.advanceTimersByTimeAsync(1);

      expect(viewport).not.toHaveAttribute('data-scrolling');
    });
  });

  it('throws a descriptive error when rendered outside <ScrollArea.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ScrollAreaViewportHost, { mode: 'outside-root' })).toThrow(
        'Base UI: ScrollAreaRootContext is missing. ScrollArea parts must be placed within <ScrollArea.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
