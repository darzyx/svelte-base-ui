import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import TooltipRootHost from './__fixtures__/TooltipRootHost.svelte';

afterEach(async () => {
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore
  }
});

function center(element: Element) {
  const rect = element.getBoundingClientRect();
  return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}

describe('<Tooltip.Root /> (browser)', () => {
  describe.each([
    { name: 'contained triggers', variant: 'contained' as const },
    { name: 'detached triggers', variant: 'detached' as const },
    { name: 'multiple detached triggers', variant: 'multiple-detached' as const },
  ])('when using $name', ({ variant }) => {
    it('should open when the trigger is focused', async () => {
      const screen = await render(TooltipRootHost, { variant });

      const trigger = screen.getByRole('button', { name: 'Toggle' }).element() as HTMLElement;
      trigger.focus();

      await expect.element(screen.getByText('Content')).toBeVisible();
    });

    it('marks the popup as instant when opened by focus, but not when opened by hover', async () => {
      const screen = await render(TooltipRootHost, {
        variant,
        triggerProps: { delay: 0, closeDelay: 0, style: 'margin: 40px;' },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' }).element() as HTMLElement;
      trigger.focus();

      await expect.element(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'focus');

      trigger.blur();
      await expect.poll(() => document.querySelector('[data-testid="popup"]')).toBeNull();

      trigger.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }),
      );
      trigger.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));

      await expect.element(screen.getByTestId('popup')).toBeVisible();
      expect(screen.getByTestId('popup').element().hasAttribute('data-instant')).toBe(false);
    });
  });

  describe('animations', () => {
    it('toggles instant animations for adjacent tooltips only while opening', async () => {
      const screen = await render(TooltipRootHost, { scenario: 'anim-instant-adjacent' });

      const firstTrigger = screen.getByTestId('trigger-1');
      const secondTrigger = screen.getByTestId('trigger-2');

      await userEvent.hover(firstTrigger);

      const firstPopup = screen.getByTestId('popup-1');
      await expect.element(firstPopup).toBeVisible();
      expect((firstPopup.element() as HTMLElement).dataset.instant).toBe(undefined);

      await userEvent.hover(secondTrigger);

      const secondPopup = screen.getByTestId('popup-2');
      await expect.element(secondPopup).toHaveAttribute('data-instant', 'delay');
      expect(secondPopup.element().getAnimations().length).toBe(0);

      await expect
        .poll(() => secondPopup.element().hasAttribute('data-starting-style'))
        .toBe(false);

      await userEvent.hover(document.body, { position: { x: 0, y: 0 } });

      await expect.element(secondPopup).toHaveAttribute('data-ending-style', '');
      expect((secondPopup.element() as HTMLElement).dataset.instant).toBe(undefined);
      expect(secondPopup.element().getAnimations().length).toBe(1);
    });

    it('unmounts an exiting tooltip when another tooltip opens', async () => {
      const handleFirstOpenChange = vi.fn();
      const screen = await render(TooltipRootHost, {
        scenario: 'anim-unmount-exiting',
        rootProps: { onOpenChange: handleFirstOpenChange },
      });

      const firstTrigger = screen.getByTestId('trigger-1');
      const secondTrigger = screen.getByTestId('trigger-2');

      await userEvent.hover(firstTrigger);
      const firstPopup = screen.getByTestId('popup-1');
      await expect.element(firstPopup).toBeVisible();

      await userEvent.hover(document.body, { position: { x: 0, y: 0 } });

      await expect.poll(() => firstPopup.element().getAnimations().length).toBe(1);

      await userEvent.hover(secondTrigger);
      await expect.element(screen.getByTestId('popup-2')).toBeVisible();

      await expect.poll(() => document.querySelector('[data-testid="popup-1"]')).toBeNull();
      // The first tooltip was already closing, so it reports only its open and its hover close.
      expect(handleFirstOpenChange).toHaveBeenCalledTimes(2);
    });

    it('inline opacity: 0 is removed before user CSS transitions run', async () => {
      const screen = await render(TooltipRootHost, { scenario: 'anim-opacity-no-transition' });

      await userEvent.hover(screen.getByTestId('trigger'));

      const popup = screen.getByTestId('popup');
      await expect.element(popup).toBeVisible();

      await expect
        .poll(() => {
          const el = popup.element() as HTMLElement;
          const opacityAnimations = el
            .getAnimations()
            .filter((a) => (a as CSSTransition).transitionProperty === 'opacity');
          return {
            opacity: Number(getComputedStyle(el).opacity),
            opacityAnimationCount: opacityAnimations.length,
          };
        })
        .toEqual({ opacity: 1, opacityAnimationCount: 0 });
    });
  });

  it('tracks the cursor on the first delayed hover when trackCursorAxis is x', async () => {
    const screen = await render(TooltipRootHost, { scenario: 'track-cursor' });

    const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
    const triggerRect = trigger.getBoundingClientRect();
    const cursorX = triggerRect.left + 240;
    const cursorY = triggerRect.top + 20;

    trigger.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        clientX: cursorX,
        clientY: cursorY,
      }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: false, clientX: cursorX, clientY: cursorY }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: cursorX, clientY: cursorY }),
    );

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toBeVisible();

    await expect
      .poll(() => {
        const positionerRect = positioner.element().getBoundingClientRect();
        const positionerCenterX = positionerRect.left + positionerRect.width / 2;
        return Math.abs(positionerCenterX - cursorX);
      })
      .toBeLessThanOrEqual(2);
  });

  it('stops tracking the cursor after trackCursorAxis is disabled while closed', async () => {
    const screen = await render(TooltipRootHost, { scenario: 'track-cursor-disable' });

    const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
    const triggerRect = trigger.getBoundingClientRect();
    const cursorX = triggerRect.left + 240;
    const cursorY = triggerRect.top + 20;

    trigger.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        clientX: cursorX,
        clientY: cursorY,
      }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: false, clientX: cursorX, clientY: cursorY }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: cursorX, clientY: cursorY }),
    );

    const trackedPositioner = screen.getByTestId('positioner');
    await expect.element(trackedPositioner).toBeVisible();

    await expect
      .poll(() => {
        const rect = trackedPositioner.element().getBoundingClientRect();
        return Math.abs(rect.left + rect.width / 2 - cursorX);
      })
      .toBeLessThanOrEqual(2);

    trigger.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    await expect.poll(() => document.querySelector('[data-testid="positioner"]')).toBeNull();

    await screen.getByRole('button', { name: 'Disable tracking' }).click();

    trigger.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: false, clientX: cursorX, clientY: cursorY }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: cursorX, clientY: cursorY }),
    );

    const untrackedPositioner = screen.getByTestId('positioner');
    await expect.element(untrackedPositioner).toBeVisible();

    await expect
      .poll(() => {
        const rect = untrackedPositioner.element().getBoundingClientRect();
        const triggerCenterX = triggerRect.left + triggerRect.width / 2;
        return Math.abs(rect.left + rect.width / 2 - triggerCenterX);
      })
      .toBeLessThanOrEqual(2);
  });

  it('updates the tracked cursor position after closing and reopening', async () => {
    const screen = await render(TooltipRootHost, { scenario: 'track-cursor' });

    const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
    const triggerRect = trigger.getBoundingClientRect();
    const firstCursorX = triggerRect.left + 240;
    const secondCursorX = triggerRect.left + 60;
    const cursorY = triggerRect.top + 20;

    trigger.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        clientX: firstCursorX,
        clientY: cursorY,
      }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: false, clientX: firstCursorX, clientY: cursorY }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: firstCursorX, clientY: cursorY }),
    );

    const firstPositioner = screen.getByTestId('positioner');
    await expect.element(firstPositioner).toBeVisible();

    await expect
      .poll(() => {
        const rect = firstPositioner.element().getBoundingClientRect();
        return Math.abs(rect.left + rect.width / 2 - firstCursorX);
      })
      .toBeLessThanOrEqual(2);

    trigger.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    await expect.poll(() => document.querySelector('[data-testid="positioner"]')).toBeNull();

    trigger.dispatchEvent(
      new MouseEvent('mouseenter', { bubbles: false, clientX: secondCursorX, clientY: cursorY }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: secondCursorX, clientY: cursorY }),
    );

    const secondPositioner = screen.getByTestId('positioner');
    await expect.element(secondPositioner).toBeVisible();

    await expect
      .poll(() => {
        const rect = secondPositioner.element().getBoundingClientRect();
        return Math.abs(rect.left + rect.width / 2 - secondCursorX);
      })
      .toBeLessThanOrEqual(2);
  });

  describe('hoverable popup', () => {
    it('survives the trip from the trigger to the popup, then closes after leaving it', async () => {
      const screen = await render(TooltipRootHost, { scenario: 'hoverable-popup' });

      const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
      trigger.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }),
      );
      trigger.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));

      const popup = screen.getByTestId('popup');
      await expect.element(popup).toBeVisible();
      const popupEl = popup.element() as HTMLElement;

      trigger.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false, ...center(popupEl) }));
      popupEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await Promise.resolve();

      expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();

      const outsideEl = screen.getByRole('button', { name: 'Outside' }).element() as HTMLElement;
      popupEl.dispatchEvent(
        new MouseEvent('mouseleave', {
          bubbles: false,
          relatedTarget: document.body,
          ...center(outsideEl),
        }),
      );

      await expect.poll(() => document.querySelector('[data-testid="popup"]')).toBeNull();
    });

    it('closes on that same trip when `disableHoverablePopup` is set', async () => {
      const screen = await render(TooltipRootHost, {
        scenario: 'hoverable-popup',
        disableHoverablePopup: true,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
      trigger.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }),
      );
      trigger.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));

      const popup = screen.getByTestId('popup');
      await expect.element(popup).toBeVisible();
      const popupEl = popup.element() as HTMLElement;

      trigger.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false, ...center(popupEl) }));
      popupEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

      await expect.poll(() => document.querySelector('[data-testid="popup"]')).toBeNull();
    });
  });
});
