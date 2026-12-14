import type { Component } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import ConformanceHost from './__fixtures__/ConformanceHost.svelte';
import { renderAndHydrate } from './hydrate.js';

export interface ConformanceOptions {
  /**
   * Expected DOM constructor of the default rendered element (e.g. `HTMLSpanElement`, `HTMLButtonElement`).
   */
  refInstanceof: new (...args: any[]) => HTMLElement;
  /**
   * Optional wrapper component (e.g. a Root provider needed by sub-parts like `Switch.Thumb`).
   */
  wrapper?: Component<any, any, any>;
  wrapperProps?: Record<string, any>;
  /**
   * Additional props passed to the component under test.
   */
  componentProps?: Record<string, any>;
  /**
   * Tag used when testing the `render` snippet (defaults to `'section'`).
   */
  renderTag?: string;
  /**
   * Set true on button-like parts (`disabled` + `onclick` + Space/Enter keyboard activation)
   * to verify disabled click suppression and `preventBaseUIHandler()` on `onkeydown`.
   */
  isButtonLike?: boolean;
  /**
   * Skip hydration test only when a component intentionally renders nothing on SSR (e.g. Portal).
   */
  skipHydration?: boolean;
}

/**
 * Shared Base UI conformance suite for Svelte 5 components.
 * Verifies prop forwarding, `class` (string, ClassValue, state callback, order),
 * `style` (string, object, state callback), `bind:ref`, `render` snippet, user `{@attach}`
 * forwarding and stability, event merging, and real SSR -> client `hydrate()`.
 */
export function describeConformance(
  component: Component<any, any, any>,
  getOptions: () => ConformanceOptions,
): void {
  describe('Base UI conformance', () => {
    it('forwards arbitrary HTML attributes to the rendered element', () => {
      const opts = getOptions();
      const { getByTestId } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          'data-custom-attr': 'hello',
        },
      });

      const el = getByTestId('conformance-target');
      expect(el).toHaveAttribute('data-custom-attr', 'hello');
    });

    it('binds ref to the expected DOM element instance', () => {
      const opts = getOptions();
      let capturedRef: HTMLElement | null = null;

      const { getByTestId } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
        },
        onRef: (el: HTMLElement | null) => {
          capturedRef = el;
        },
      });

      const el = getByTestId('conformance-target');
      expect(capturedRef).toBe(el);
      expect(capturedRef).toBeInstanceOf(opts.refInstanceof);
    });

    it('supports class as string, ClassValue array/object, and state callback', () => {
      const opts = getOptions();

      const r0 = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          class: 'plain-class',
        },
      });
      expect(r0.getByTestId('conformance-target')).toHaveClass('plain-class');
      r0.unmount();

      const { getByTestId, unmount } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          class: ['alpha', { beta: true, gamma: false }],
        },
      });
      expect(getByTestId('conformance-target')).toHaveClass('alpha', 'beta');
      expect(getByTestId('conformance-target')).not.toHaveClass('gamma');
      unmount();

      let receivedState: unknown;
      const r2 = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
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
      const opts = getOptions();

      const r0 = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          style: 'background-color: rgb(0, 128, 0); font-weight: 700',
        },
      });
      const el0 = r0.getByTestId('conformance-target');
      expect(el0.style.backgroundColor).toBe('rgb(0, 128, 0)');
      expect(el0.style.fontWeight).toBe('700');
      r0.unmount();

      const { getByTestId, unmount } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          style: { color: 'rgb(255, 0, 0)', zIndex: 5 },
        },
      });
      const el1 = getByTestId('conformance-target');
      expect(el1.style.color).toBe('rgb(255, 0, 0)');
      expect(el1.style.zIndex).toBe('5');
      unmount();

      const r2 = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          style: () => ({ opacity: 0.5 }),
        },
      });
      expect(r2.getByTestId('conformance-target').style.opacity).toBe('0.5');
    });

    it('supports custom rendering via the render snippet with ref, props, and class order', () => {
      const opts = getOptions();
      let capturedRef: HTMLElement | null = null;
      let capturedState: unknown;

      const { getByTestId } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          class: 'user-cls',
        },
        useRenderSnippet: true,
        renderTag: opts.renderTag ?? 'span',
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
      const classes = el.className.split(/\s+/).filter(Boolean);
      expect(classes).toContain('user-cls');
      expect(classes).toContain('snippet-cls');
      expect(classes.indexOf('user-cls')).toBeLessThan(classes.indexOf('snippet-cls'));
      expect(capturedRef).toBe(el);
      expect(capturedState).toBeTypeOf('object');
    });

    it('forwards user attachments and keeps them stable across prop updates', async () => {
      const opts = getOptions();
      const onAttach = vi.fn();
      const onDetach = vi.fn();
      const userAttachment = (node: HTMLElement) => {
        onAttach(node);
        return () => {
          onDetach(node);
        };
      };

      const { getByTestId, rerender, unmount } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          'data-tick': '1',
        },
        userAttachment,
      });

      const el = getByTestId('conformance-target');
      expect(onAttach).toHaveBeenCalledTimes(1);
      expect(onAttach).toHaveBeenCalledWith(el);
      expect(onDetach).toHaveBeenCalledTimes(0);

      await rerender({
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          'data-tick': '2',
        },
        userAttachment,
      });

      expect(el).toHaveAttribute('data-tick', '2');
      expect(onAttach).toHaveBeenCalledTimes(1);
      expect(onDetach).toHaveBeenCalledTimes(0);

      unmount();
      expect(onDetach).toHaveBeenCalledTimes(1);
    });

    it('merges user DOM event handlers and exposes preventBaseUIHandler()', () => {
      const opts = getOptions();
      let hasPreventFn = false;
      const onClick = vi.fn((event: any) => {
        hasPreventFn = typeof event.preventBaseUIHandler === 'function';
      });

      const { getByTestId } = render(ConformanceHost, {
        component,
        wrapper: opts.wrapper,
        wrapperProps: opts.wrapperProps,
        componentProps: {
          ...opts.componentProps,
          'data-testid': 'conformance-target',
          onclick: onClick,
        },
      });

      fireEvent.click(getByTestId('conformance-target'));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(hasPreventFn).toBe(true);
    });

    if (getOptions().isButtonLike) {
      it('suppresses user onclick when disabled and honors preventBaseUIHandler() on keydown', () => {
        const opts = getOptions();
        const onClick = vi.fn();

        const r1 = render(ConformanceHost, {
          component,
          wrapper: opts.wrapper,
          wrapperProps: opts.wrapperProps,
          componentProps: {
            ...opts.componentProps,
            'data-testid': 'conformance-target',
            disabled: true,
            onclick: onClick,
          },
        });
        fireEvent.click(r1.getByTestId('conformance-target'));
        expect(onClick).not.toHaveBeenCalled();
        r1.unmount();

        const onActivatedClick = vi.fn();
        const r2 = render(ConformanceHost, {
          component,
          wrapper: opts.wrapper,
          wrapperProps: opts.wrapperProps,
          componentProps: {
            ...opts.componentProps,
            'data-testid': 'conformance-target',
            nativeButton: false,
            onclick: onActivatedClick,
            onkeydown: (e: any) => {
              e.preventBaseUIHandler();
            },
          },
          useRenderSnippet: true,
          renderTag: 'span',
        });
        fireEvent.keyDown(r2.getByTestId('conformance-target'), { key: 'Enter' });
        expect(onActivatedClick).not.toHaveBeenCalled();
        r2.unmount();
      });
    }

    it('hydrates from real SSR markup without warnings, errors, or duplicate IDs', async (ctx) => {
      const opts = getOptions();
      if (opts.skipHydration) {
        ctx.skip();
      }

      const result = await renderAndHydrate({
        component: ConformanceHost,
        props: {
          component,
          wrapper: opts.wrapper,
          wrapperProps: opts.wrapperProps,
          componentProps: {
            ...opts.componentProps,
            'data-testid': 'conformance-target',
          },
        },
      });

      try {
        expect(result.container.querySelector('[data-testid="conformance-target"]')).not.toBeNull();
      } finally {
        result.cleanup();
      }
    });
  });
}
