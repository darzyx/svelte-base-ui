import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import ViewportConformanceHost from './__fixtures__/ViewportConformanceHost.svelte';
import type { ViewportConformanceKind } from './viewportConformanceTests.js';

const morphStyles = `
  [data-transitioning] [data-current] {
    transition: transform 250ms linear, opacity 250ms linear;
  }
  [data-transitioning] [data-current][data-starting-style] {
    transform: translateX(30%);
    opacity: 0;
  }
  [data-transitioning] [data-previous] {
    transition: transform 250ms linear, opacity 250ms linear;
  }
  [data-transitioning] [data-previous][data-ending-style] {
    transform: translateX(-30%);
    opacity: 0;
  }
`;

function describeViewportBrowser(kind: ViewportConformanceKind, openOn: 'click' | 'focus') {
  const rootProps = kind === 'menu' ? { modal: false } : {};

  async function activate(locator: any) {
    if (openOn === 'click') {
      await locator.click();
    } else {
      // Hover activates Tooltip & PreviewCard consistently across Chromium, WebKit, and Firefox
      await userEvent.hover(locator);
    }
  }

  describe(`Viewport browser conformance (${kind})`, () => {
    it('creates [data-previous] and [data-current] morphing containers and sets data-activation-direction on trigger switch', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: morphStyles,
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: first');

      await activate(screen.getByTestId('trigger2'));

      const viewport = screen.getByTestId('viewport');
      await expect.element(viewport).toHaveAttribute('data-transitioning');
      await expect
        .poll(() => viewport.element().getAttribute('data-activation-direction'))
        .toContain('right');
      await expect
        .poll(() => viewport.element().querySelector('[data-previous]')?.textContent?.trim())
        .toBe('Content: first');
      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.textContent?.trim())
        .toBe('Content: second');

      // Once transition finishes, previous container is removed and transitioning flag clears
      await expect
        .poll(() => viewport.element().hasAttribute('data-transitioning'))
        .toBe(false);
      expect(viewport.element().querySelector('[data-previous]')).toBe(null);
    });

    it('reverses activation direction when switching back from right trigger to left trigger', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: morphStyles,
      });

      await activate(screen.getByTestId('trigger2'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: second');

      await activate(screen.getByTestId('trigger1'));

      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().getAttribute('data-activation-direction'))
        .toContain('left');
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: first');
    });

    it('shows the latest content after rapid trigger changes', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: morphStyles,
        triggers: [
          { id: 't1', testId: 'trigger1', payload: 'one', label: 'One' },
          { id: 't2', testId: 'trigger2', payload: 'two', label: 'Two' },
          { id: 't3', testId: 'trigger3', payload: 'three', label: 'Three' },
        ],
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: one');

      await activate(screen.getByTestId('trigger2'));
      await activate(screen.getByTestId('trigger3'));

      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.textContent?.trim())
        .toBe('Content: three');
      await expect
        .poll(() => viewport.element().hasAttribute('data-transitioning'))
        .toBe(false);
      expect(viewport.element().querySelector('[data-previous]')).toBe(null);
    });
  });
}

describeViewportBrowser('popover', 'click');
describeViewportBrowser('tooltip', 'focus');
describeViewportBrowser('preview-card', 'focus');
describeViewportBrowser('menu', 'click');
