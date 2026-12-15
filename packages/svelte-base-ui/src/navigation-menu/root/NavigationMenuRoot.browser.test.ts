import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { tick } from 'svelte';
import NavMenuRootHost from '../__fixtures__/NavMenuRootHost.svelte';

function mockAnimations(element: HTMLElement) {
  type MockAnimation = {
    finished: Promise<void>;
    resolveFinished: (() => void) | null;
  };

  function createAnimation(): MockAnimation {
    let resolveFinished: (() => void) | null = null;

    return {
      finished: new Promise<void>((resolve) => {
        resolveFinished = resolve;
      }),
      resolveFinished,
    };
  }

  let currentAnimation = createAnimation();
  let activeAnimations: MockAnimation[] = [];

  Object.defineProperty(element, 'getAnimations', {
    configurable: true,
    value: () =>
      activeAnimations.map((animation) => ({
        finished: animation.finished,
      })),
  });

  return {
    start() {
      currentAnimation = createAnimation();
      activeAnimations.push(currentAnimation);
      return currentAnimation;
    },
    finish(animation: MockAnimation = currentAnimation) {
      const finished = animation.finished;
      animation.resolveFinished?.();
      animation.resolveFinished = null;
      activeAnimations = activeAnimations.filter((item) => item !== animation);
      return finished;
    },
  };
}

afterEach(async () => {
  await userEvent.unhover(document.body);
  cleanup();
});

describe('<NavigationMenu.Root /> (browser)', () => {
  it('blocks pointer events on sibling top-level triggers when opened through real hover', async () => {
    const screen = await render(NavMenuRootHost, { scenario: 'basic' });
    const trigger = screen.getByTestId('trigger-1');
    const triggerEl = trigger.element() as HTMLElement;
    const siblingTrigger = screen.getByTestId('trigger-2').element() as HTMLElement;
    const topLevelList = triggerEl.closest('ul') as HTMLElement;

    await userEvent.hover(trigger);

    await expect.poll(() => topLevelList.style.pointerEvents).toBe('none');
    expect(getComputedStyle(siblingTrigger).pointerEvents).toBe('none');
  });

  it('restores hover open after a touch click closes outside', async () => {
    const screen = await render(NavMenuRootHost, {
      scenario: 'basic',
      withOutsideButton: true,
    });
    const trigger1 = screen.getByTestId('trigger-1').element() as HTMLElement;
    const trigger2 = screen.getByTestId('trigger-2');

    trigger1.dispatchEvent(
      new PointerEvent('pointerenter', { bubbles: false, pointerType: 'touch' }),
    );
    trigger1.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
    );
    trigger1.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
    trigger1.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await tick();

    await expect.poll(() => document.querySelector('[data-testid="popup-1"]')).not.toBeNull();

    await userEvent.click(screen.getByTestId('outside'));
    await expect.poll(() => document.querySelector('[data-testid="popup-1"]')).toBeNull();

    await userEvent.hover(trigger2);
    await expect.poll(() => document.querySelector('[data-testid="popup-2"]')).not.toBeNull();
  });

  it('restores hover open after touching a nested submenu trigger and closing outside', async () => {
    const screen = await render(NavMenuRootHost, {
      scenario: 'inline-nested',
      withOutsideButton: true,
    });
    const trigger = screen.getByTestId('trigger-1');
    const triggerEl = trigger.element() as HTMLElement;

    triggerEl.dispatchEvent(
      new PointerEvent('pointerenter', { bubbles: false, pointerType: 'touch' }),
    );
    triggerEl.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
    );
    triggerEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await tick();

    await expect
      .poll(() => document.querySelector('[data-testid="nested-trigger-2"]'))
      .not.toBeNull();
    const nestedTrigger2 = document.querySelector(
      '[data-testid="nested-trigger-2"]',
    ) as HTMLElement;

    nestedTrigger2.dispatchEvent(
      new PointerEvent('pointerenter', { bubbles: false, pointerType: 'touch' }),
    );
    nestedTrigger2.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
    );
    nestedTrigger2.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }),
    );
    nestedTrigger2.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await tick();

    await expect
      .poll(() => document.querySelector('[data-testid="nested-popup-2"]'))
      .not.toBeNull();

    await userEvent.click(screen.getByTestId('outside'));
    await expect.poll(() => document.querySelector('[data-testid="popup-1"]')).toBeNull();

    await userEvent.hover(trigger);
    await expect.poll(() => document.querySelector('[data-testid="popup-1"]')).not.toBeNull();
  });

  it('closes on the short exit path after switching content', async () => {
    const animationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

    try {
      function waitForAnimationFrame() {
        return new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      }

      const onOpenChangeComplete = vi.fn();
      const screen = await render(NavMenuRootHost, {
        scenario: 'scoped-popup-exit',
        onOpenChangeComplete,
      });

      const triggerProduct = screen.getByTestId('trigger-product').element() as HTMLElement;
      const triggerLearn = screen.getByTestId('trigger-learn').element() as HTMLElement;

      triggerProduct.click();
      await tick();

      await expect
        .poll(() => document.querySelector('.test-navigation-menu-content'))
        .not.toBeNull();
      const productContent = document.querySelector('.test-navigation-menu-content') as HTMLElement;
      const productContentAnimations = mockAnimations(productContent);
      const productContentCloseAnimation = productContentAnimations.start();

      triggerLearn.click();
      await tick();

      await expect.poll(() => triggerLearn.getAttribute('aria-expanded')).toBe('true');
      expect(triggerProduct.getAttribute('aria-expanded')).toBe('false');
      const popupRoot = document.querySelector('[data-testid="popup-root"]') as HTMLElement;

      await waitForAnimationFrame();
      await tick();
      await productContentAnimations.finish(productContentCloseAnimation);
      await tick();

      await expect
        .poll(() =>
          popupRoot.getAnimations().some((animation) => animation.playState !== 'finished'),
        )
        .toBe(false);

      triggerLearn.focus();

      const closeStart = performance.now();
      triggerLearn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await tick();

      await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[false]]);

      expect(performance.now() - closeStart).toBeLessThan(325);
    } finally {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
    }
  });
});
