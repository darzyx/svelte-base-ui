import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { REASONS } from '../../internals/reasons.js';
import type { CollapsibleRootChangeEventDetails } from '../types.js';
import CollapsiblePanelUpstreamHost from './__fixtures__/CollapsiblePanelUpstreamHost.svelte';

const PANEL_CONTENT = 'This is panel content';

function fireBeforeMatch(element: Element) {
  element.dispatchEvent(
    new window.Event('beforematch', {
      bubbles: true,
      cancelable: false,
    }),
  );
  flushSync();
}

function waitForAnimationFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

function injectStyle(css: string): () => void {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return () => styleEl.remove();
}

describe('<Collapsible.Panel /> (browser)', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    for (const fn of cleanups.splice(0)) {
      fn();
    }
  });

  describe('prop: keepMounted', () => {
    it('hides the panel after external controlled close when true and no animations are applied', async () => {
      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'keep-mounted-external',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const externalTrigger = screen.getByRole('button', { name: 'toggle externally' });
      const panel = screen.getByText(PANEL_CONTENT);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.element(panel).toHaveAttribute('hidden');
      await expect.element(panel).toHaveAttribute('data-closed');
      await expect.element(panel).not.toHaveAttribute('data-ending-style');

      await userEvent.click(externalTrigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.element(panel).not.toHaveAttribute('hidden');
      await expect.element(panel).toHaveAttribute('data-open');

      await userEvent.click(externalTrigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.element(panel).toHaveAttribute('hidden');
      await expect.element(panel).toHaveAttribute('data-closed');
      await expect.element(panel).not.toHaveAttribute('data-ending-style');
    });
  });

  describe('CSS transitions', () => {
    it('applies data-starting-style while opening', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition: height 100ms linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-starting',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
      trigger.click();
      flushSync();

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      expect(panel).toHaveAttribute('data-starting-style');
      expect(panel).toHaveAttribute('data-open');
    });

    it('restores a measured height before applying closing transition styles', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition: height 200ms linear;
          }
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-closing',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const panel = screen.getByTestId('panel').element() as HTMLElement;

      await expect
        .poll(() => panel.style.getPropertyValue('--collapsible-panel-height'))
        .toBe('auto');

      (trigger.element() as HTMLElement).click();

      await expect
        .poll(() => ({
          endingStyle: panel.hasAttribute('data-ending-style'),
          height: panel.style.getPropertyValue('--collapsible-panel-height'),
        }))
        .toEqual({ endingStyle: true, height: expect.stringMatching(/px$/) });
    });

    it('unmounts a zero-size panel without waiting for unrelated transitions', async () => {
      cleanups.push(
        injectStyle(`
          .zero-size-panel {
            overflow: hidden;
            width: 0;
            height: 0;
            opacity: 1;
            transition: opacity 10s linear;
          }
          .zero-size-panel[data-ending-style] {
            opacity: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-zero-size',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-open');

      trigger.click();
      flushSync();
      await waitForAnimationFrame();
      await waitForAnimationFrame();

      await expect.poll(() => screen.getByTestId('panel').query()).toBe(null);
    });

    it('finishes closing when the render function removes the panel element', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-removable',
        onOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await expect.element(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');

      await userEvent.click(trigger);
      await waitForAnimationFrame();

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
      await expect.element(trigger).not.toHaveAttribute('data-ending-style');
    });

    it('preserves inline alignment styles while measuring an opening panel', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      cleanups.push(() => warnSpy.mockRestore());

      cleanups.push(
        injectStyle(`
          @keyframes panel-fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .mixed-motion-panel {
            height: var(--collapsible-panel-height);
            transition: height 100ms linear;
            animation: panel-fade-in 100ms linear;
          }
          .mixed-motion-panel[data-starting-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-alignment',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
      const panel = screen.getByTestId('panel').element() as HTMLElement;

      trigger.click();
      flushSync();

      expect(panel).toHaveAttribute('data-starting-style');
      expect(panel.style.getPropertyValue('justify-content')).toBe('initial');
      expect(panel.style.getPropertyPriority('justify-content')).toBe('important');
      expect(warnSpy).toHaveBeenCalledWith(
        'Base UI: CSS transitions and CSS animations both detected on Collapsible or Accordion panel. Only one of either animation type should be used.',
      );

      await waitForAnimationFrame();
      await waitForAnimationFrame();

      expect(panel.style.justifyContent).toBe('center');
    });

    it('keeps exit transitions working after a close is interrupted by reopening', async () => {
      cleanups.push(
        injectStyle(`
          .interruptible-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition: height 10s linear;
          }
          .interruptible-panel[data-starting-style],
          .interruptible-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-interrupt',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const panel = screen.getByTestId('panel');

      await userEvent.click(trigger);
      await expect.element(panel).toHaveAttribute('data-ending-style');

      await userEvent.click(trigger);
      await expect.element(panel).toHaveAttribute('data-open');
      await expect.element(panel).not.toHaveAttribute('data-starting-style');

      (trigger.element() as HTMLElement).click();
      flushSync();

      await expect.element(panel).toHaveAttribute('data-ending-style');
      expect(screen.getByTestId('panel').element()).toBe(panel.element());
    });

    it('keeps the measured size when an open animation finishes during a close commit', async () => {
      const abortSpy = vi.spyOn(AbortController.prototype, 'abort').mockImplementation(() => {});
      let animationStarted = false;
      const animation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
      animation.play();
      cleanups.push(() => {
        animation.cancel();
        abortSpy.mockRestore();
      });

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-open-anim-on-close',
        onOpenChangeResolveAnim: (open: boolean) => {
          if (!open && animationStarted) {
            animation.finish();
          }
        },
        onPanelRef: (node: HTMLElement | null) => {
          if (node) {
            node.getAnimations = () => {
              if (node.hasAttribute('data-open')) {
                animationStarted = true;
                return [animation];
              }
              return [];
            };
          }
        },
      });

      const panel = screen.getByText(PANEL_CONTENT).element() as HTMLElement;

      await waitForAnimationFrame();
      await waitForAnimationFrame();
      await expect.poll(() => animationStarted).toBe(true);

      (screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement).click();
      flushSync();
      await Promise.resolve();

      expect(panel.style.getPropertyValue('--collapsible-panel-height')).toMatch(/px$/);
    });

    it('does not restart the entrance transition when a close animation finishes after reopening', async () => {
      const abortSpy = vi.spyOn(AbortController.prototype, 'abort').mockImplementation(() => {});
      let closeAnimationStarted = false;
      const closeAnimation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
      closeAnimation.play();
      cleanups.push(() => {
        closeAnimation.cancel();
        abortSpy.mockRestore();
      });

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'transition-close-anim-on-reopen',
        onPanelRef: (node: HTMLElement | null) => {
          if (node) {
            node.getAnimations = () => {
              if (node.hasAttribute('data-ending-style')) {
                closeAnimationStarted = true;
                return [closeAnimation];
              }
              return [];
            };
          }
        },
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
      const panel = screen.getByText(PANEL_CONTENT);

      trigger.click();
      flushSync();
      await expect.poll(() => closeAnimationStarted).toBe(true);

      trigger.click();
      flushSync();
      await expect.element(panel).toHaveAttribute('data-open');
      await expect.element(panel).not.toHaveAttribute('data-starting-style');

      closeAnimation.finish();
      await Promise.resolve();
      await Promise.resolve();

      await expect.element(panel).toHaveAttribute('data-open');
      await expect.element(panel).not.toHaveAttribute('data-starting-style');
    });
  });

  describe('CSS animations', () => {
    it('does not run the mount animation when initially open', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes panel-slide-down-init {
            from { height: 0; }
            to { height: var(--collapsible-panel-height); }
          }
          .animation-test-panel[data-open] {
            overflow: hidden;
            animation: panel-slide-down-init 100ms linear;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'anim-initial-open',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      expect(panel).toHaveAttribute('data-open');
      expect(panel.getAnimations().length).toBe(0);
      expect(getComputedStyle(panel).animationName).toBe('none');
    });

    it('animates on reopen after an initially open panel is removed by the render function', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes removable-panel-open {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .removable-animation-panel[data-open] {
            animation: removable-panel-open 10s linear;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'anim-removable',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      expect((screen.getByTestId('panel').element() as HTMLElement).getAnimations()).toHaveLength(
        0,
      );

      await userEvent.click(trigger);
      await expect.poll(() => screen.getByTestId('panel').query()).toBe(null);

      (trigger.element() as HTMLElement).click();
      await expect.poll(() => screen.getByTestId('panel').query()).not.toBe(null);

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      expect(panel).toHaveAttribute('data-open');
      expect(getComputedStyle(panel).animationName).toBe('removable-panel-open');
      expect(panel.getAnimations()).toHaveLength(1);
    });

    it('still animates on close and reopen after being initially open', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes panel-slide-down-cr {
            from { height: 0; }
            to { height: var(--collapsible-panel-height); }
          }
          @keyframes panel-slide-up-cr {
            from { height: var(--collapsible-panel-height); }
            to { height: 0; }
          }
          .animation-test-panel[data-open] {
            overflow: hidden;
            animation: panel-slide-down-cr 200ms linear;
          }
          .animation-test-panel[data-closed] {
            overflow: hidden;
            animation: panel-slide-up-cr 200ms linear;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'anim-close-reopen',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const panel = screen.getByTestId('panel').element() as HTMLElement;

      expect(panel.getAnimations().length).toBe(0);

      (trigger.element() as HTMLElement).click();
      await expect
        .poll(() => ({
          closed: panel.hasAttribute('data-closed'),
          animations: panel.getAnimations().length,
        }))
        .toEqual({ closed: true, animations: 1 });

      (trigger.element() as HTMLElement).click();
      await expect
        .poll(() => ({
          open: panel.hasAttribute('data-open'),
          animations: panel.getAnimations().length,
        }))
        .toEqual({ open: true, animations: 1 });
    });

    it('restores measured dimensions before applying a closing keyframe animation', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes panel-slide-up-dims {
            from { height: var(--collapsible-panel-height); }
            to { height: 0; }
          }
          .closing-animation-panel[data-closed] {
            overflow: hidden;
            animation: panel-slide-up-dims 200ms linear;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'anim-closing-dims',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const panel = screen.getByTestId('panel').element() as HTMLElement;

      await expect
        .poll(() => panel.style.getPropertyValue('--collapsible-panel-height'))
        .toBe('auto');

      (trigger.element() as HTMLElement).click();

      await expect
        .poll(() => ({
          endingStyle: panel.hasAttribute('data-ending-style'),
          height: panel.style.getPropertyValue('--collapsible-panel-height'),
          animations: panel.getAnimations().length,
        }))
        .toEqual({ endingStyle: true, height: expect.stringMatching(/px$/), animations: 1 });
    });

    it('still animates on reopen after being initially open when only open keyframes are defined', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes panel-slide-down-oo {
            from { height: 0; }
            to { height: var(--collapsible-panel-height); }
          }
          .animation-test-panel[data-open] {
            overflow: hidden;
            animation: panel-slide-down-oo 200ms linear;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'anim-open-only',
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const panel = screen.getByTestId('panel').element() as HTMLElement;

      expect(panel.getAnimations().length).toBe(0);

      await userEvent.click(trigger);
      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-closed');

      (trigger.element() as HTMLElement).click();
      await expect
        .poll(() => ({
          open: panel.hasAttribute('data-open'),
          animations: panel.getAnimations().length,
        }))
        .toEqual({ open: true, animations: 1 });
    });
  });

  describe.skipIf(!('onbeforematch' in window))('interrupted beforematch opens', () => {
    it('keeps the temporary zero animation duration until the panel closes', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes panel-slide-down-bm {
            from { height: 0; }
            to { height: var(--collapsible-panel-height); }
          }
          @keyframes panel-slide-up-bm {
            from { height: var(--collapsible-panel-height); }
            to { height: 0; }
          }
          .animation-test-panel {
            overflow: hidden;
            animation-duration: 123ms;
          }
          .animation-test-panel[data-open] {
            animation-name: panel-slide-down-bm;
          }
          .animation-test-panel[data-closed] {
            animation-name: panel-slide-up-bm;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-anim-duration',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      const trigger = screen.getByRole('button', { name: 'Trigger' });

      fireBeforeMatch(panel);

      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-open');
      await waitForAnimationFrame();
      await waitForAnimationFrame();

      expect(getComputedStyle(panel).animationDuration).toBe('0s');

      (trigger.element() as HTMLElement).click();
      await expect
        .poll(() => ({
          closed: panel.hasAttribute('data-closed'),
          animations: panel.getAnimations().length,
        }))
        .toEqual({ closed: true, animations: 1 });

      expect(getComputedStyle(panel).animationDuration).toBe('0.123s');
    });

    it('restores the transition duration before the first close after a beforematch open', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition-property: height;
            transition-duration: 999ms;
            transition-timing-function: linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-transition-duration',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      const trigger = screen.getByRole('button', { name: 'Trigger' });

      fireBeforeMatch(panel);

      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-open');
      await waitForAnimationFrame();
      await waitForAnimationFrame();

      expect(getComputedStyle(panel).transitionDuration).toBe('0s');

      (trigger.element() as HTMLElement).click();

      await expect
        .poll(() => ({
          endingStyle: panel.hasAttribute('data-ending-style'),
          transitionDuration: panel.style.transitionDuration,
          animations: panel.getAnimations().length,
        }))
        .toEqual({ endingStyle: true, transitionDuration: '123ms', animations: 1 });
    });

    it('does not suppress a later animated open after a no-motion beforematch open', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition: height 100ms linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-no-motion',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const enableMotion = screen.getByRole('button', { name: 'enable motion' });

      fireBeforeMatch(panel);
      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-open');

      await userEvent.click(trigger);
      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-closed');

      await userEvent.click(enableMotion);
      (trigger.element() as HTMLElement).click();
      flushSync();

      expect(panel).toHaveAttribute('data-open');
      expect(panel.style.transitionDuration).toBe('123ms');
    });

    it('does not keep a hidden transition running after a hiddenUntilFound panel closes', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            opacity: 1;
            transition:
              height 1000ms linear,
              opacity 1000ms linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
            opacity: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-no-hidden-transition',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      const trigger = screen.getByRole('button', { name: 'Trigger' });

      await userEvent.click(trigger);
      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-open');

      await userEvent.click(trigger);
      await expect
        .poll(() => panel.getAttribute('hidden'), { timeout: 3000 })
        .toBe('until-found');

      await waitForAnimationFrame();
      await waitForAnimationFrame();

      expect(
        panel.getAnimations().filter((animation) => animation.playState !== 'finished').length,
      ).toBe(0);
      expect(getComputedStyle(panel).opacity).toBe('0');
    });
  });

  describe.skipIf(!('onbeforematch' in window))('prop: hiddenUntilFound', () => {
    it('does not open or suppress the next trigger open when beforematch is canceled', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition-property: height;
            transition-duration: 999ms;
            transition-timing-function: linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const handleOpenChange = vi.fn(
        (_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
          if (eventDetails.reason === REASONS.none) {
            eventDetails.cancel();
          }
        },
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-canceled',
        onOpenChange: handleOpenChange,
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      const trigger = screen.getByRole('button', { name: 'Trigger' });

      fireBeforeMatch(panel);
      panel.removeAttribute('hidden');

      expect(handleOpenChange).toHaveBeenCalledOnce();
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(panel).toHaveAttribute('data-closed');
      expect(panel).toHaveAttribute('data-starting-style');
      expect(getComputedStyle(panel).height).toBe('0px');

      await expect.poll(() => panel.getAttribute('hidden')).toBe('until-found');

      await userEvent.click(trigger);

      expect(handleOpenChange).toHaveBeenCalledTimes(2);
      expect(panel).toHaveAttribute('data-open');
      expect(panel.style.transitionDuration).toBe('123ms');
    });

    it('expands the panel while beforematch is being dispatched', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition-property: height;
            transition-duration: 999ms;
            transition-timing-function: linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-expands',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      expect(panel).toHaveAttribute('data-starting-style');

      let startingStyleWhenRevealed: boolean | undefined;
      let heightWhenRevealed: string | undefined;

      panel.addEventListener('beforematch', () => {
        startingStyleWhenRevealed = panel.hasAttribute('data-starting-style');
        panel.removeAttribute('hidden');
        heightWhenRevealed = getComputedStyle(panel).height;
      });

      fireBeforeMatch(panel);

      expect(startingStyleWhenRevealed).toBe(false);
      expect(heightWhenRevealed).not.toBe('0px');
    });

    it('re-collapses the panel when the open state never arrives', async () => {
      cleanups.push(
        injectStyle(`
          .transition-test-panel {
            overflow: hidden;
            height: var(--collapsible-panel-height);
            transition-property: height;
            transition-duration: 999ms;
            transition-timing-function: linear;
          }
          .transition-test-panel[data-starting-style],
          .transition-test-panel[data-ending-style] {
            height: 0;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-recollapse-transition',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      expect(panel).toHaveAttribute('data-starting-style');

      fireBeforeMatch(panel);
      panel.removeAttribute('hidden');

      await expect.poll(() => panel.getAttribute('hidden')).toBe('until-found');
      expect(panel).toHaveAttribute('data-starting-style');
      expect(getComputedStyle(panel).height).toBe('0px');

      await userEvent.click(screen.getByRole('button', { name: 'Rerender' }));
      expect(panel).toHaveAttribute('data-starting-style');
      expect(getComputedStyle(panel).height).toBe('0px');

      await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));
      expect(panel).toHaveAttribute('data-open');
      expect(getComputedStyle(panel).transitionDuration).toBe('0.123s');
    });

    it('re-collapses a keyframe panel when the open state never arrives', async () => {
      cleanups.push(
        injectStyle(`
          @keyframes test-panel-slide-down-rc {
            from { height: 0; }
            to { height: var(--collapsible-panel-height); }
          }
          @keyframes test-panel-slide-up-rc {
            from { height: var(--collapsible-panel-height); }
            to { height: 0; }
          }
          .animation-test-panel {
            overflow: hidden;
          }
          .animation-test-panel[data-open] {
            animation: test-panel-slide-down-rc 100ms ease-out;
          }
          .animation-test-panel[data-closed] {
            animation: test-panel-slide-up-rc 100ms ease-in;
          }
        `),
      );

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-recollapse-keyframe',
      });

      const panel = screen.getByTestId('panel').element() as HTMLElement;
      const trigger = screen.getByRole('button', { name: 'Trigger' });

      await userEvent.click(trigger);
      await userEvent.click(trigger);

      await expect.poll(() => panel.getAttribute('hidden')).toBe('until-found');
      expect(panel).not.toHaveAttribute('data-starting-style');

      fireBeforeMatch(panel);
      panel.removeAttribute('hidden');

      await expect.poll(() => panel.getAttribute('hidden')).toBe('until-found');
      expect(panel).not.toHaveAttribute('data-starting-style');

      (trigger.element() as HTMLElement).click();
      await expect.element(screen.getByTestId('panel')).toHaveAttribute('data-open');

      expect(getComputedStyle(panel).animationDuration).toBe('0.1s');
      expect(panel.getAnimations().length).toBeGreaterThan(0);
    });

    it('uses `hidden="until-found"` to hide panel when true', async () => {
      const handleOpenChange = vi.fn();

      const screen = await render(CollapsiblePanelUpstreamHost, {
        scenario: 'beforematch-basic',
        onOpenChange: handleOpenChange,
      });

      const panel = screen.getByText(PANEL_CONTENT).element() as HTMLElement;
      fireBeforeMatch(panel);

      expect(handleOpenChange.mock.calls.length).toBe(1);
      expect(panel).toHaveAttribute('data-open');
    });
  });
});
