import type { Component } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import ConformanceHost from './__fixtures__/ConformanceHost.svelte';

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
   * Tag used when testing the `render` snippet (defaults to `'span'`, or `'button'` if button).
   */
  renderTag?: string;
}

/**
 * Shared Base UI conformance suite for Svelte 5 components.
 * Verifies prop forwarding, `class` (string, ClassValue, state callback),
 * `style` (string, object, state callback), `bind:ref`, and `render` snippet.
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

    it('supports custom rendering via the render snippet with ref & props wired automatically', () => {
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
          class: 'custom-cls',
        },
        useRenderSnippet: true,
        renderTag: opts.renderTag ?? 'span',
        onRef: (el: HTMLElement | null) => {
          capturedRef = el;
        },
        onState: (s: unknown) => {
          capturedState = s;
        },
      });

      const el = getByTestId('conformance-target');
      expect(el).toHaveAttribute('data-custom-render', '');
      expect(el).toHaveClass('custom-cls');
      expect(capturedRef).toBe(el);
      expect(capturedState).toBeTypeOf('object');
    });
  });
}
