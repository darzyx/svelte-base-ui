import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import ViewportConformanceHost from './__fixtures__/ViewportConformanceHost.svelte';
import type { ViewportConformanceKind } from './viewportConformanceTests.js';

beforeEach(() => {
  (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = false;
});

afterEach(async () => {
  (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = true;
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore if body is empty
  }
});

function getMorphAnimationStyles(duration: string): string {
  return `
    [data-transitioning] [data-previous] {
      animation: slide-out ${duration} ease-out forwards;
    }
    [data-transitioning] [data-current] {
      animation: slide-in ${duration} ease-out forwards;
    }
    @keyframes slide-out {
      from { transform: translateX(0); opacity: 1; }
      to { transform: translateX(-30%); opacity: 0; }
    }
    @keyframes slide-in {
      from { transform: translateX(30%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
}

const morphTransitionStyles = `
  [data-transitioning] [data-current] {
    transition: transform 10s linear, opacity 10s linear;
  }
  [data-transitioning] [data-current][data-starting-style] {
    transform: translateX(30%);
    opacity: 0;
  }
  [data-transitioning] [data-previous] {
    transition: transform 10s linear, opacity 10s linear;
  }
  [data-transitioning] [data-previous][data-ending-style] {
    transform: translateX(-30%);
    opacity: 0;
  }
`;

function getActivationDirectionTokens(viewport: HTMLElement): string[] {
  return (viewport.getAttribute('data-activation-direction') ?? '').split(' ').filter(Boolean);
}

function getTriggerStyle(top: number, left: number): string {
  return `position: fixed; top: ${top}px; left: ${left}px; width: 100px; height: 50px;`;
}

function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function describeViewportBrowser(kind: ViewportConformanceKind, openOn: 'click' | 'focus') {
  const rootProps = kind === 'menu' ? { modal: false } : {};

  async function activate(locator: any) {
    if (openOn === 'click') {
      await locator.click();
    } else {
      await userEvent.hover(locator);
    }
  }

  describe(`Viewport browser conformance (${kind})`, () => {
    it('creates morphing containers during transitions with inert, CSS size vars, and exact activation direction tokens', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: getMorphAnimationStyles('0.3s'),
        triggers: [
          {
            id: 'trigger-1',
            testId: 'trigger1',
            payload: 0,
            label: 'Trigger 1',
            style: getTriggerStyle(10, 10),
          },
          {
            id: 'trigger-2',
            testId: 'trigger2',
            payload: 1,
            label: 'Trigger 2',
            style: getTriggerStyle(100, 200),
          },
        ],
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: 0');
      const viewport = screen.getByTestId('viewport');
      expect(viewport.element()).not.toHaveAttribute('data-transitioning');
      expect(viewport.element()).not.toHaveAttribute('data-activation-direction');

      await activate(screen.getByTestId('trigger2'));

      let previousContainer: HTMLElement | null = null;
      await expect
        .poll(() => {
          previousContainer = viewport.element().querySelector('[data-previous]');
          return previousContainer;
        })
        .not.toBeNull();

      expect(viewport.element()).toHaveAttribute('data-transitioning', '');
      expect(getActivationDirectionTokens(viewport.element() as HTMLElement)).toEqual([
        'right',
        'down',
      ]);
      expect(previousContainer!).toHaveAttribute('inert');
      expect(previousContainer!.textContent?.trim()).toBe('Content: 0');
      expect(previousContainer!.style.getPropertyValue('--popup-width')).toMatch(
        /^\d+(?:\.\d+)?px$/,
      );
      expect(previousContainer!.style.getPropertyValue('--popup-height')).toMatch(
        /^\d+(?:\.\d+)?px$/,
      );

      const currentContainer = viewport.element().querySelector('[data-current]');
      expect(currentContainer).not.toBeNull();
      expect(currentContainer!.textContent?.trim()).toBe('Content: 1');

      await expect
        .poll(() => viewport.element().querySelector('[data-previous]'))
        .toBeNull();
      expect(viewport.element()).not.toHaveAttribute('data-transitioning');
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: 1');
    });

    it('sets `data-activation-direction` from the previous to the new trigger (left up)', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: getMorphAnimationStyles('0.2s'),
        triggers: [
          {
            id: 'trigger-1',
            testId: 'trigger1',
            payload: 0,
            label: 'Trigger 1',
            style: getTriggerStyle(100, 200),
          },
          {
            id: 'trigger-2',
            testId: 'trigger2',
            payload: 1,
            label: 'Trigger 2',
            style: getTriggerStyle(10, 10),
          },
        ],
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: 0');

      await activate(screen.getByTestId('trigger2'));

      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => getActivationDirectionTokens(viewport.element() as HTMLElement))
        .toEqual(['left', 'up']);
    });

    it('creates morphing containers after a kept-mounted popup closes and reopens', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        portalProps: { keepMounted: true },
        customStyle: getMorphAnimationStyles('0.2s'),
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

      await userEvent.keyboard('{Escape}');
      await expect
        .poll(() => screen.getByTestId('popup').element().closest('[hidden]'))
        .not.toBeNull();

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

    it('shows the latest content after rapid trigger changes', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: getMorphAnimationStyles('0.2s'),
        triggers: [
          { id: 't1', testId: 'trigger1', payload: 1, label: 'One' },
          { id: 't2', testId: 'trigger2', payload: 2, label: 'Two' },
          { id: 't3', testId: 'trigger3', payload: 3, label: 'Three' },
        ],
      });

      await activate(screen.getByTestId('trigger1'));
      await activate(screen.getByTestId('trigger2'));
      await activate(screen.getByTestId('trigger3'));
      await activate(screen.getByTestId('trigger1'));

      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.textContent?.trim())
        .toBe('Content: 1');
      await expect
        .poll(() => viewport.element().hasAttribute('data-transitioning'))
        .toBe(false);
      expect(viewport.element().querySelector('[data-previous]')).toBe(null);
    });

    it('keeps the latest transition active during rapid trigger changes', async () => {
      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: getMorphAnimationStyles('10s'),
        triggers: [
          { id: 't1', testId: 'trigger1', payload: 1, label: 'One' },
          { id: 't2', testId: 'trigger2', payload: 2, label: 'Two' },
          { id: 't3', testId: 'trigger3', payload: 3, label: 'Three' },
        ],
      });

      await activate(screen.getByTestId('trigger1'));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('Content: 1');

      await activate(screen.getByTestId('trigger2'));
      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.getAnimations().length ?? 0)
        .toBe(1);
      await waitSingleFrame();

      await activate(screen.getByTestId('trigger3'));
      await waitSingleFrame();

      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.textContent?.trim())
        .toBe('Content: 3');
      expect(viewport.element().querySelector('[data-current]')?.getAnimations()).toHaveLength(1);
      expect(viewport.element()).toHaveAttribute('data-transitioning', '');
      expect(viewport.element().querySelector('[data-previous]')?.textContent?.trim()).toBe(
        'Content: 2',
      );
      await expect
        .poll(() =>
          viewport.element().querySelector('[data-previous]')?.getAttribute('data-ending-style'),
        )
        .toBe('');
      expect(viewport.element().querySelector('[data-current]')).not.toHaveAttribute(
        'data-starting-style',
      );
    });

    it('cleans up the transition when a lagging payload remounts the current container', async () => {
      const triggersInitial = [
        {
          id: 't1',
          testId: 'trigger1',
          payload: undefined as unknown,
          label: 'Trigger 1',
          style: getTriggerStyle(10, 10),
        },
        {
          id: 't2',
          testId: 'trigger2',
          payload: undefined as unknown,
          label: 'Trigger 2',
          style: getTriggerStyle(100, 200),
        },
      ];

      const screen = await render(ViewportConformanceHost, {
        kind,
        rootProps,
        customStyle: morphTransitionStyles,
        triggers: triggersInitial,
      });

      await activate(screen.getByTestId('trigger1'));
      const viewport = screen.getByTestId('viewport');
      await expect
        .poll(() => viewport.element().querySelector('[data-current]'))
        .not.toBeNull();

      await activate(screen.getByTestId('trigger2'));

      await expect
        .poll(() => viewport.element().querySelector('[data-previous]'))
        .not.toBeNull();
      await expect
        .poll(
          () => viewport.element().querySelector('[data-previous]')?.getAnimations().length ?? 0,
        )
        .toBeGreaterThanOrEqual(1);
      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.getAnimations().length ?? 0)
        .toBeGreaterThanOrEqual(1);

      await waitSingleFrame();
      await waitSingleFrame();

      const containerBeforePayload = viewport.element().querySelector('[data-current]');

      await screen.rerender({
        kind,
        rootProps,
        customStyle: morphTransitionStyles,
        triggers: [
          triggersInitial[0]!,
          {
            ...triggersInitial[1]!,
            payload: 'ready',
          },
        ],
      });

      await expect
        .poll(() => viewport.element().querySelector('[data-current]'))
        .not.toBe(containerBeforePayload);
      expect(viewport.element().querySelector('[data-current]')?.textContent?.trim()).toBe(
        'Content: ready',
      );

      await expect
        .poll(() => viewport.element().querySelector('[data-current]')?.getAnimations().length ?? 0)
        .toBeGreaterThanOrEqual(1);

      await waitSingleFrame();
      await waitSingleFrame();
      await waitSingleFrame();
      await waitSingleFrame();
      expect(viewport.element().querySelector('[data-previous]')).not.toBeNull();

      await expect
        .poll(() => {
          viewport
            .element()
            .querySelectorAll('[data-previous], [data-current]')
            .forEach((el) => {
              el.getAnimations().forEach((anim) => anim.finish());
            });
          return viewport.element().querySelector('[data-previous]');
        })
        .toBeNull();

      await expect
        .poll(() => viewport.element().hasAttribute('data-transitioning'))
        .toBe(false);
    });
  });
}

describeViewportBrowser('popover', 'click');
describeViewportBrowser('tooltip', 'focus');
describeViewportBrowser('preview-card', 'focus');
describeViewportBrowser('menu', 'click');
