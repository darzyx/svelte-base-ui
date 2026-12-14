import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import ViewportConformanceHost from './__fixtures__/ViewportConformanceHost.svelte';
import type { ViewportConformanceKind } from './viewportConformanceTests.js';

afterEach(async () => {
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore if body is empty
  }
});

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

    it('remounts the [data-current] container when the active trigger changes', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: first');
      const firstContainer = screen.getByTestId('viewport').element().querySelector('[data-current]');
      expect(firstContainer).not.toBeNull();

      await activate(screen.getByTestId('trigger2'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: second');
      const secondContainer = screen.getByTestId('viewport').element().querySelector('[data-current]');
      expect(secondContainer).not.toBeNull();
      expect(secondContainer).not.toBe(firstContainer);
    });

    it('creates morphing containers after a kept-mounted popup closes and reopens', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        portalProps: { keepMounted: true },
        customStyle: morphStyles,
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: first');

      await activate(screen.getByTestId('trigger2'));
      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().querySelector('[data-previous]'))
        .not.toBeNull();
      await expect
        .poll(() => viewport.element().querySelector('[data-previous]'))
        .toBeNull();

      // Close via Escape and wait for popup to hide
      await userEvent.keyboard('{Escape}');
      await expect
        .poll(() => screen.getByTestId('popup').element().closest('[hidden]'))
        .not.toBeNull();

      // Reopen on trigger1, then switch to trigger2 — morphing containers must still be created
      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: first');

      await activate(screen.getByTestId('trigger2'));
      await expect
        .poll(() => viewport.element().querySelector('[data-previous]')?.textContent?.trim())
        .toBe('Content: first');
      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.textContent?.trim())
        .toBe('Content: second');
    });

    it('computes vertical activation directions (down/up) for vertically stacked triggers', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: morphStyles,
        triggers: [
          {
            id: 't-top',
            testId: 'trigger1',
            payload: 'top',
            label: 'Top',
            style: 'position: fixed; top: 20px; left: 20px;',
          },
          {
            id: 't-bottom',
            testId: 'trigger2',
            payload: 'bottom',
            label: 'Bottom',
            style: 'position: fixed; top: 200px; left: 20px;',
          },
        ],
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: top');

      await activate(screen.getByTestId('trigger2'));
      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().getAttribute('data-activation-direction'))
        .toContain('down');
    });
  });
}

describeViewportBrowser('popover', 'click');
describeViewportBrowser('tooltip', 'focus');
describeViewportBrowser('preview-card', 'focus');
describeViewportBrowser('menu', 'click');
