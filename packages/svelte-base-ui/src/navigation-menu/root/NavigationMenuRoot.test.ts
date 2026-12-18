import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { NavigationMenu, type NavigationMenuRootChangeEventDetails } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { PATIENT_CLICK_THRESHOLD } from '../../internals/constants.js';
import { OPEN_DELAY } from '../utils/constants.js';
import type { TextDirection } from '../../direction-provider/index.js';
import NavMenuRootHost from '../__fixtures__/NavMenuRootHost.svelte';
import NavMenuInsidePopupHost from './__fixtures__/NavMenuInsidePopupHost.svelte';

type FalsyNavigationMenuValue = 0 | '' | false;

const falsyNavigationMenuValueCases = [
  ['0', 0],
  ['empty string', ''],
  ['false', false],
] as const satisfies ReadonlyArray<[string, FalsyNavigationMenuValue]>;

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

function mockBoundingClientRect(
  element: Element,
  rect: { x: number; y: number; width: number; height: number },
) {
  const domRect = {
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
    top: rect.y,
    left: rect.x,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
    toJSON: () => ({}),
  };

  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => domRect,
  });
}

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

function mockResizeObserver() {
  const originalResizeObserver = globalThis.ResizeObserver;

  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;

  return () => {
    globalThis.ResizeObserver = originalResizeObserver;
  };
}

function primeOpenPopupSize(
  popupRoot: HTMLElement,
  positioner: HTMLElement,
  width: number,
  height: number,
) {
  popupRoot.style.setProperty('--popup-width', 'auto');
  popupRoot.style.setProperty('--popup-height', 'auto');
  positioner.style.setProperty('--positioner-width', `${width}px`);
  positioner.style.setProperty('--positioner-height', `${height}px`);
}

function getPopupSizeVars(popupRoot: HTMLElement, positioner: HTMLElement) {
  return {
    popupWidth: popupRoot.style.getPropertyValue('--popup-width'),
    popupHeight: popupRoot.style.getPropertyValue('--popup-height'),
    positionerWidth: positioner.style.getPropertyValue('--positioner-width'),
    positionerHeight: positioner.style.getPropertyValue('--positioner-height'),
  };
}

function setupUser() {
  return userEvent.setup({
    advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    pointerEventsCheck: 0,
  });
}

describe('<NavigationMenu.Root />', () => {
  describeConformance(NavigationMenu.Root, () => ({
    refInstanceof: window.HTMLElement,
  }));

  describe('behavior', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('does not apply aria-orientation to the top-level list or root element', () => {
      render(NavMenuRootHost, { scenario: 'orientation-attrs' });

      expect(screen.getByTestId('top-level-root')).not.toHaveAttribute('aria-orientation');
      expect(screen.getByTestId('top-level-list')).not.toHaveAttribute('aria-orientation');
    });

    it('does not apply aria-orientation to nested lists or root elements', () => {
      render(NavMenuRootHost, { scenario: 'orientation-attrs' });

      expect(screen.getByTestId('nested-root')).not.toHaveAttribute('aria-orientation');
      expect(screen.getByTestId('nested-list')).not.toHaveAttribute('aria-orientation');
    });

    describe('interactions', () => {
      it('opens on hover with mouse input', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(50);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('blocks pointer events on the list while traversing from a top-level trigger to the popup', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');
        const siblingTrigger = screen.getByTestId('trigger-2');
        const topLevelList = trigger.closest('ul') as HTMLElement;

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(50);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(topLevelList.style.pointerEvents).toBe('none');
        expect(document.body.style.pointerEvents).toBe('');
        expect(getComputedStyle(siblingTrigger).pointerEvents).toBe('none');

        await fireEvent.mouseEnter(screen.getByTestId('top-level-positioner'));
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('');
      });

      it('reapplies top-level safePolygon pointer events after returning from the popup and switching triggers', async () => {
        render(NavMenuRootHost, { scenario: 'with-top-level-link' });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');
        const topLevelLink = screen.getByTestId('top-level-link');
        const topLevelList = trigger1.closest('ul') as HTMLElement;

        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const positioner = screen.getByTestId('top-level-positioner');

        expect(topLevelList.style.pointerEvents).toBe('none');
        expect(document.body.style.pointerEvents).toBe('');
        expect(getComputedStyle(topLevelLink).pointerEvents).toBe('none');

        await fireEvent.mouseEnter(positioner);
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('');

        await fireEvent.mouseLeave(positioner, { relatedTarget: trigger1 });
        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('none');
        expect(document.body.style.pointerEvents).toBe('');
        expect(getComputedStyle(topLevelLink).pointerEvents).toBe('none');

        await fireEvent.mouseEnter(positioner);
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('');

        await fireEvent.mouseLeave(positioner, { relatedTarget: trigger2 });
        await fireEvent.mouseEnter(trigger2);
        await fireEvent.mouseMove(trigger2);
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('none');
        expect(document.body.style.pointerEvents).toBe('');
        expect(getComputedStyle(topLevelLink).pointerEvents).toBe('none');
        expect(trigger2).toHaveAttribute('aria-expanded', 'true');
        expect(screen.queryByTestId('popup-2')).not.toBe(null);
      });

      it('keeps top-level safePolygon pointer events active when switching directly to a different trigger', async () => {
        render(NavMenuRootHost, { scenario: 'with-top-level-link' });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');
        const topLevelLink = screen.getByTestId('top-level-link');
        const topLevelList = trigger1.closest('ul') as HTMLElement;

        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        await fireEvent.mouseEnter(trigger2);
        await fireEvent.mouseMove(trigger2);
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('none');
        expect(document.body.style.pointerEvents).toBe('');
        expect(getComputedStyle(trigger1).pointerEvents).toBe('none');
        expect(getComputedStyle(topLevelLink).pointerEvents).toBe('none');
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        expect(trigger2).toHaveAttribute('aria-expanded', 'true');
        expect(screen.queryByTestId('popup-2')).not.toBe(null);
      });

      it('clears top-level safePolygon pointer events on trigger pointerdown', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');
        const topLevelList = trigger.closest('ul') as HTMLElement;

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(topLevelList.style.pointerEvents).toBe('none');

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });

        expect(topLevelList.style.pointerEvents).toBe('');
      });

      it('scopes safePolygon pointer events to the document for a custom list element', async () => {
        render(NavMenuRootHost, { scenario: 'custom-list' });

        const trigger = screen.getByText('Trigger 1');
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(document.body.style.pointerEvents).toBe('none');
        expect(screen.getByTestId('custom-list').style.pointerEvents).toBe('');

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        expect(document.body.style.pointerEvents).toBe('');

        const secondTrigger = screen.getByText('Trigger 2');
        await fireEvent.mouseEnter(secondTrigger);
        await flushMicrotasks();

        expect(secondTrigger).toHaveAttribute('aria-expanded', 'true');
        expect(document.body.style.pointerEvents).toBe('none');

        await fireEvent.pointerDown(secondTrigger, { pointerType: 'mouse' });
        expect(document.body.style.pointerEvents).toBe('');
      });

      it('opens on click with mouse input', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('does not open on hover with touch input', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.pointerEnter(trigger, { pointerType: 'touch' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });

      it.each([
        ['horizontal', 'right', 'left'],
        ['vertical', 'down', 'up'],
      ] as const)(
        'reports %s activation direction when switching in either direction',
        async (orientation, forwardDirection, backwardDirection) => {
          render(NavMenuRootHost, { scenario: 'basic', orientation });
          const trigger1 = screen.getByTestId('trigger-1');
          const trigger2 = screen.getByTestId('trigger-2');

          if (orientation === 'horizontal') {
            mockBoundingClientRect(trigger1, { x: 0, y: 0, width: 80, height: 32 });
            mockBoundingClientRect(trigger2, { x: 120, y: 0, width: 80, height: 32 });
          } else {
            mockBoundingClientRect(trigger1, { x: 0, y: 0, width: 80, height: 32 });
            mockBoundingClientRect(trigger2, { x: 0, y: 80, width: 80, height: 32 });
          }

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          await fireEvent.click(trigger2);
          await flushMicrotasks();

          expect(screen.getByTestId('popup-2')).toHaveAttribute(
            'data-activation-direction',
            forwardDirection,
          );

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          expect(screen.getByTestId('popup-1')).toHaveAttribute(
            'data-activation-direction',
            backwardDirection,
          );
        },
      );

      it('opens on click with touch input', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.pointerDown(trigger, { pointerType: 'touch' });
        await fireEvent.pointerUp(trigger, { pointerType: 'touch' });
        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('restores hover open after a quick click then trigger switch', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');

        await user.hover(trigger1);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });

        await user.click(trigger1);
        await flushMicrotasks();

        await user.hover(trigger2);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-2')).not.toBe(null);
        });

        await user.unhover(trigger2);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-2')).toBe(null);
        });

        await user.hover(trigger1);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });
      });

      it('closes after pointerdown on a link in a hover-open popup when pointer leaves', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger1 = screen.getByTestId('trigger-1');

        await user.hover(trigger1);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });

        const popup1 = screen.getByTestId('popup-1');
        const link1 = within(popup1).getByText('Link 1');

        await user.hover(link1);
        await fireEvent.pointerDown(link1, { pointerType: 'mouse' });
        await user.unhover(link1);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).toBe(null);
        });
      });

      it('does not close menu when clicking a different trigger with mouse', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');

        await fireEvent.click(trigger1);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.click(trigger2);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-2')).not.toBe(null);
        expect(trigger2).toHaveAttribute('aria-expanded', 'true');
      });

      it('does not close menu when clicking a different trigger on touch', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');

        await fireEvent.click(trigger1);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.pointerDown(trigger2, { pointerType: 'touch' });
        await fireEvent.pointerUp(trigger2, { pointerType: 'touch' });
        await fireEvent.click(trigger2);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-2')).not.toBe(null);
        expect(trigger2).toHaveAttribute('aria-expanded', 'true');
      });

      it('returns focus to trigger when closing menu', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });

        const trigger = screen.getByTestId('trigger-1');

        await user.click(trigger);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);

        const link = screen.getByRole('link', { name: 'Link 1' });
        link.focus();
        await tick();
        expect(link).toHaveFocus();

        await user.keyboard('{Escape}');

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).toBe(null);
        });
        expect(trigger).toHaveFocus();
      });

      it('respects focus outside when clicking menu', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });

        const trigger = screen.getByTestId('trigger-1');
        const last = screen.getByTestId('last');

        await user.click(trigger);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveFocus();

        await user.click(last);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(last).toHaveFocus();
      });

      it('does not restore focus to the trigger when closed via hover', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);

        const popup = await screen.findByTestId('popup-1');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.mouseLeave(trigger);
        await fireEvent.mouseLeave(popup);
        await vi.advanceTimersByTimeAsync(50);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).toBe(null);
        });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).not.toHaveFocus();
      });

      it('does not restore focus to the trigger when focus moves outside', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });

        const trigger = screen.getByTestId('trigger-1');
        const last = screen.getByTestId('last');

        trigger.focus();
        await tick();

        await user.click(trigger);
        await user.tab();
        await user.tab();
        await user.tab();
        await user.tab();

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).toBe(null);
        });
        expect(last).toHaveFocus();
        expect(trigger).not.toHaveFocus();
      });
    });

    describe('patient click threshold', () => {
      it('stays open if hovered then clicked within the patient threshold', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('closes if hovered then clicked after the patient threshold', async () => {
        render(NavMenuRootHost, { scenario: 'basic' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD);

        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });
    });

    describe('prop: defaultValue', () => {
      it('should respect defaultValue', async () => {
        render(NavMenuRootHost, { scenario: 'basic', defaultValue: 'item-1' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('disables popup and arrow transitions while a kept portal opens', async () => {
        render(NavMenuRootHost, { scenario: 'kept-portal-arrow' });

        await fireEvent.click(screen.getByTestId('trigger-1'));

        expect(screen.getByTestId('popup-root')).toHaveStyle({
          transition: 'none',
        });
        expect(screen.getByTestId('arrow')).toHaveStyle({
          transition: 'none',
        });

        await waitFor(() => {
          expect(screen.getByTestId('popup-root')).not.toHaveStyle({
            transition: 'none',
          });
        });
        expect(screen.getByTestId('arrow')).not.toHaveStyle({
          transition: 'none',
        });
      });
    });

    describe('prop: onValueChange', () => {
      it('should call onValueChange when value changes', async () => {
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'basic', onValueChange });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');

        await fireEvent.click(trigger1);
        await flushMicrotasks();
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.lastCall?.[0]).toBe('item-1');

        await fireEvent.click(trigger2);
        await flushMicrotasks();
        expect(onValueChange).toHaveBeenCalledTimes(2);
        expect(onValueChange.mock.lastCall?.[0]).toBe('item-2');
      });

      it('does not open when onValueChange cancels the interaction', async () => {
        const onValueChange = vi.fn(
          (_nextValue: any, eventDetails: NavigationMenuRootChangeEventDetails) => {
            eventDetails.cancel();
          },
        );
        render(NavMenuRootHost, { scenario: 'basic', onValueChange });

        await fireEvent.click(screen.getByTestId('trigger-1'));
        await flushMicrotasks();

        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('trigger-1')).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-1')).toBe(null);
      });

      it('does not emit a duplicate onValueChange when switching items via keyboard', async () => {
        const user = setupUser();
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'basic', onValueChange });
        const trigger1 = screen.getByTestId('trigger-1');
        const trigger2 = screen.getByTestId('trigger-2');

        await user.click(trigger1);
        await flushMicrotasks();
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.lastCall?.[0]).toBe('item-1');

        trigger1.focus();
        await tick();
        await user.keyboard('{ArrowRight}');
        await flushMicrotasks();
        expect(trigger2).toHaveFocus();
        expect(onValueChange.mock.calls.filter((call) => call[0] === 'item-2')).toHaveLength(0);

        await user.keyboard('{ArrowDown}');
        await flushMicrotasks();

        expect(onValueChange.mock.calls.filter((call) => call[0] === 'item-2')).toHaveLength(1);
        expect(trigger2).toHaveAttribute('aria-expanded', 'true');
      });

      it.each(falsyNavigationMenuValueCases)(
        'treats a falsy item value (%s) as a valid open value',
        async (_label, itemValue) => {
          const onValueChange = vi.fn();
          render(NavMenuRootHost, {
            scenario: 'falsy-value',
            falsyValue: itemValue,
            onValueChange,
          });

          const trigger = screen.getByTestId('trigger-0');

          await fireEvent.click(trigger);
          await flushMicrotasks();

          expect(onValueChange).toHaveBeenCalledTimes(1);
          expect(onValueChange.mock.lastCall?.[0]).toBe(itemValue);
          expect(trigger).toHaveAttribute('aria-expanded', 'true');
          expect(screen.queryByTestId('popup-0')).not.toBe(null);
        },
      );

      it('should be controlled by value prop', async () => {
        const { rerender } = render(NavMenuRootHost, { scenario: 'basic', value: 'item-1' });

        let trigger1 = screen.getByTestId('trigger-1');
        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');

        await rerender({ scenario: 'basic', value: 'item-2' });

        const trigger2 = screen.getByTestId('trigger-2');
        await fireEvent.mouseLeave(trigger1);
        await fireEvent.mouseEnter(trigger2);
        await fireEvent.mouseMove(trigger2);
        await flushMicrotasks();

        trigger1 = screen.getByTestId('trigger-1');
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        expect(trigger2).toHaveAttribute('aria-expanded', 'true');
      });

      async function expectPopupSizePreservedWhenControlledValueClosesExternally(
        keepMountedPortal = false,
      ) {
        const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
        const originalOffsetWidth = Object.getOwnPropertyDescriptor(
          HTMLElement.prototype,
          'offsetWidth',
        );
        const originalOffsetHeight = Object.getOwnPropertyDescriptor(
          HTMLElement.prototype,
          'offsetHeight',
        );
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

        try {
          function isPopupOpen() {
            return screen.queryByTestId('popup-1')?.hasAttribute('data-open') ?? false;
          }

          Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
            configurable: true,
            get() {
              if (this.getAttribute('data-testid') === 'popup-root') {
                return isPopupOpen() ? 675 : 0;
              }
              return originalOffsetWidth?.get?.call(this) ?? 0;
            },
          });
          Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
            configurable: true,
            get() {
              if (this.getAttribute('data-testid') === 'popup-root') {
                return isPopupOpen() ? 220 : 0;
              }
              return originalOffsetHeight?.get?.call(this) ?? 0;
            },
          });

          const { rerender } = render(NavMenuRootHost, {
            scenario: 'basic',
            value: 'item-1',
            keepMountedPortal,
          });

          const positioner = screen.getByTestId('top-level-positioner');
          const popupRoot = screen.getByTestId('popup-root');
          const animations = mockAnimations(popupRoot);

          animations.start();
          await rerender({ scenario: 'basic', value: null, keepMountedPortal });
          await flushMicrotasks();

          expect(popupRoot).toHaveAttribute('data-ending-style');
          expect(popupRoot.style.getPropertyValue('--popup-width')).toBe('675px');
          expect(popupRoot.style.getPropertyValue('--popup-height')).toBe('220px');
          expect(positioner.style.getPropertyValue('--positioner-width')).toBe('675px');
          expect(positioner.style.getPropertyValue('--positioner-height')).toBe('220px');

          await animations.finish();
          await flushMicrotasks();
        } finally {
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
          if (originalOffsetWidth) {
            Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
          } else {
            Reflect.deleteProperty(HTMLElement.prototype, 'offsetWidth');
          }
          if (originalOffsetHeight) {
            Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
          } else {
            Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
          }
        }
      }

      it('preserves popup size when controlled value closes externally', async () => {
        await expectPopupSizePreservedWhenControlledValueClosesExternally();
      });

      it('preserves popup size when controlled value closes externally with keepMounted portal', async () => {
        await expectPopupSizePreservedWhenControlledValueClosesExternally(true);
      });

      it('clears activation direction when controlled value closes externally after switching triggers', async () => {
        const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

        try {
          const { rerender } = render(NavMenuRootHost, { scenario: 'basic', value: 'item-1' });

          const trigger1 = screen.getByTestId('trigger-1');
          const trigger2 = screen.getByTestId('trigger-2');

          mockBoundingClientRect(trigger1, { x: 0, y: 0, width: 80, height: 32 });
          mockBoundingClientRect(trigger2, { x: 120, y: 0, width: 80, height: 32 });

          await fireEvent.click(trigger2);
          await rerender({ scenario: 'basic', value: 'item-2' });

          expect(screen.getByTestId('popup-2')).toHaveAttribute(
            'data-activation-direction',
            'right',
          );

          const exitingContent = screen.getByTestId('popup-2');
          const animations = mockAnimations(exitingContent);

          animations.start();
          await rerender({ scenario: 'basic', value: null });

          expect(exitingContent).toHaveAttribute('data-ending-style');
          expect(exitingContent).not.toHaveAttribute('data-activation-direction');

          await animations.finish();
          await flushMicrotasks();
        } finally {
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
        }
      });
    });

    describe('prop: delay', () => {
      it('respects custom delay value', async () => {
        const customDelay = 100;
        render(NavMenuRootHost, { scenario: 'basic', delay: customDelay });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(customDelay - 25);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);

        await vi.advanceTimersByTimeAsync(50);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
    });

    describe('prop: closeDelay', () => {
      it('respects custom closeDelay value', async () => {
        const customCloseDelay = 100;
        render(NavMenuRootHost, { scenario: 'basic', closeDelay: customCloseDelay });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();
        expect(screen.queryByTestId('popup-1')).not.toBe(null);

        await fireEvent.mouseLeave(trigger);
        await vi.advanceTimersByTimeAsync(customCloseDelay - 25);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);

        await vi.advanceTimersByTimeAsync(50);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });
    });

    describe('prop: disabled', () => {
      it('does not open on hover when the trigger is disabled', async () => {
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'disabled-trigger', onValueChange });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('does not open on click when the trigger is disabled', async () => {
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'disabled-trigger', onValueChange });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('does not open on touch when the trigger is disabled', async () => {
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'disabled-trigger', onValueChange });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.pointerDown(trigger, { pointerType: 'touch' });
        await fireEvent.pointerUp(trigger, { pointerType: 'touch' });
        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('does not open via keyboard when the trigger is disabled', async () => {
        const user = setupUser();
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'disabled-trigger', onValueChange });
        const trigger = screen.getByTestId('trigger-1');

        trigger.focus();
        await tick();
        await user.keyboard('{ArrowDown}');
        await flushMicrotasks();

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(onValueChange).not.toHaveBeenCalled();
      });
    });

    describe('imperative actions (close / unmount)', () => {
      it('automatically unmounts with imperative actions and completes closing once', async () => {
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onOpenChangeComplete = vi.fn();

        const { rerender } = render(NavMenuRootHost, {
          scenario: 'basic',
          value: 'item-1',
          onOpenChangeComplete,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });

        expect(actions?.unmount).toBeTypeOf('function');
        expect(screen.queryByTestId('popup-root')).not.toBe(null);

        await rerender({
          scenario: 'basic',
          value: null,
          onOpenChangeComplete,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });
        await waitFor(() => {
          expect(screen.queryByTestId('popup-root')).toBe(null);
        });
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

        actions?.unmount();
        await tick();
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('keeps the popup mounted until the unmount action completes closing', async () => {
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onOpenChangeComplete = vi.fn();
        const onValueChange = (val: any, details: NavigationMenuRootChangeEventDetails) => {
          if (val == null) {
            details.preventUnmountOnClose();
          }
        };

        const { rerender } = render(NavMenuRootHost, {
          scenario: 'basic',
          value: 'item-1',
          onOpenChangeComplete,
          onValueChange,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });
        expect(screen.queryByTestId('popup-root')).not.toBe(null);

        actions?.close();
        await flushMicrotasks();
        expect(screen.queryByTestId('popup-root')).not.toBe(null);

        await rerender({
          scenario: 'basic',
          value: null,
          onOpenChangeComplete,
          onValueChange,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });
        await flushMicrotasks();
        expect(screen.queryByTestId('popup-root')).not.toBe(null);
        expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

        actions?.unmount();
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-root')).toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('closes through the `close` action so `onValueChange` can opt out', async () => {
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onValueChange = vi.fn();

        render(NavMenuRootHost, {
          scenario: 'basic',
          defaultValue: 'item-1',
          onValueChange,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });
        expect(screen.getByTestId('trigger-1')).toHaveAttribute('aria-expanded', 'true');

        actions?.close();
        await tick();

        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0]).toBe(null);
        expect(onValueChange.mock.calls[0][1].reason).toBe('imperative-action');
        expect(screen.getByTestId('trigger-1')).toHaveAttribute('aria-expanded', 'false');
      });

      it('keeps the opt-out when the `close` action is called again while closed', async () => {
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onOpenChangeComplete = vi.fn();

        render(NavMenuRootHost, {
          scenario: 'basic',
          defaultValue: 'item-1',
          onOpenChangeComplete,
          onValueChange: (val: any, details: NavigationMenuRootChangeEventDetails) => {
            if (val == null) {
              details.preventUnmountOnClose();
            }
          },
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });

        actions?.close();
        await tick();
        actions?.close();
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-root')).not.toBe(null);
        expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

        actions?.unmount();
        await tick();
        expect(screen.queryByTestId('popup-root')).toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('keeps the opt-out when focus leaves the trigger during a manual exit', async () => {
        const user = setupUser();
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onOpenChangeComplete = vi.fn();

        render(NavMenuRootHost, {
          scenario: 'basic',
          defaultValue: 'item-1',
          withOutsideButton: true,
          onOpenChangeComplete,
          onValueChange: (val: any, details: NavigationMenuRootChangeEventDetails) => {
            if (val == null) {
              details.preventUnmountOnClose();
            }
          },
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });

        const trigger = screen.getByTestId('trigger-1');
        trigger.focus();
        await tick();
        actions?.close();
        await tick();
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByTestId('popup-root')).not.toBe(null);

        await user.click(screen.getByTestId('outside'));
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-root')).not.toBe(null);
        expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

        actions?.unmount();
        await tick();
        expect(screen.queryByTestId('popup-root')).toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('ignores `unmount` while the popup is open', async () => {
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onOpenChangeComplete = vi.fn();
        render(NavMenuRootHost, {
          scenario: 'basic',
          defaultValue: 'item-1',
          onOpenChangeComplete,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });
        const popup = screen.getByTestId('popup-root');

        actions?.unmount();
        await tick();

        expect(screen.getByTestId('popup-root')).toBe(popup);
        expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
        expect(screen.getByTestId('trigger-1')).toHaveAttribute('aria-expanded', 'true');
      });

      it('still unmounts on a later close after `unmount` was called while open', async () => {
        let actions: { close: () => void; unmount: () => void } | undefined;
        const onOpenChangeComplete = vi.fn();

        const { rerender } = render(NavMenuRootHost, {
          scenario: 'basic',
          value: 'item-1',
          onOpenChangeComplete,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });

        actions?.unmount();
        await tick();
        expect(screen.queryByTestId('popup-root')).not.toBe(null);

        await rerender({
          scenario: 'basic',
          value: null,
          onOpenChangeComplete,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });
        await waitFor(() => {
          expect(screen.queryByTestId('popup-root')).toBe(null);
        });
        expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
      });

      it('unmounts immediately when called while the popup is closing', async () => {
        const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

        try {
          let actions: { close: () => void; unmount: () => void } | undefined;
          const onValueChange = (val: any, details: NavigationMenuRootChangeEventDetails) => {
            if (val == null) {
              details.preventUnmountOnClose();
            }
          };

          const { rerender } = render(NavMenuRootHost, {
            scenario: 'basic',
            value: 'item-1',
            onValueChange,
            onActions: (a: { close: () => void; unmount: () => void }) => {
              actions = a;
            },
          });

          const popupRoot = screen.getByTestId('popup-root');
          const animations = mockAnimations(popupRoot);
          const closingAnimation = animations.start();

          await rerender({
            scenario: 'basic',
            value: null,
            onValueChange,
            onActions: (a: { close: () => void; unmount: () => void }) => {
              actions = a;
            },
          });
          await flushMicrotasks();

          expect(popupRoot).toHaveAttribute('data-ending-style');

          actions?.unmount();
          await flushMicrotasks();

          expect(screen.queryByTestId('popup-root')).toBe(null);

          await animations.finish(closingAnimation);
          await flushMicrotasks();
        } finally {
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
        }
      });
    });

    describe('prop: side', () => {
      it.each([
        ['left in LTR', 'ltr', 'left'],
        ['inline-start in LTR', 'ltr', 'inline-start'],
        ['inline-end in RTL', 'rtl', 'inline-end'],
      ] as const)(
        'pins the popup to the right edge when side is %s so it grows leftward',
        async (_label, direction, side) => {
          render(NavMenuRootHost, {
            scenario: 'side-rtl',
            direction: direction as TextDirection,
            side,
          });

          const trigger = screen.getByTestId('trigger-1');
          await fireEvent.click(trigger);
          await flushMicrotasks();

          const popup = screen.getByTestId('popup-root');
          expect(popup).toHaveAttribute('data-side', side);
          expect(popup).toHaveStyle({ position: 'absolute', top: '0px', right: '0px' });
        },
      );
    });

    describe('tabbing', () => {
      it('moves focus through the menu correctly', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });
        const trigger1 = screen.getByTestId('trigger-1');

        trigger1.focus();
        await tick();

        await fireEvent.click(trigger1);
        await flushMicrotasks();

        expect(screen.getByTestId('popup-1')).not.toBe(null);
        expect(trigger1).toHaveFocus();

        await user.tab();
        expect(screen.getByText('Link 1')).toHaveFocus();

        await user.tab();
        expect(screen.getByText('Link 2')).toHaveFocus();

        await user.tab();
        expect(screen.getByTestId('trigger-2')).toHaveFocus();

        await fireEvent.click(screen.getByTestId('trigger-2'));
        await flushMicrotasks();

        expect(screen.getByTestId('popup-2')).not.toBe(null);

        await user.tab();
        expect(screen.getByText('Link 3')).toHaveFocus();

        await user.tab();
        expect(screen.getByText('Link 4')).toHaveFocus();

        await user.tab({ shift: true });
        await user.tab({ shift: true });
        await user.tab({ shift: true });

        expect(trigger1).toHaveFocus();
      });

      it('closes the menu when tabbing forward out', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });
        const trigger = screen.getByTestId('trigger-1');

        trigger.focus();
        await tick();
        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.getByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveFocus();

        await user.tab();
        await user.tab();
        await user.tab();
        await user.tab();

        expect(screen.queryByTestId('popup-1')).toBe(null);
      });

      it('closes after tabbing out of arbitrary tabbable content', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'arbitrary-tabbable' });

        const trigger = screen.getByText('Trigger');
        trigger.focus();
        await tick();
        await fireEvent.click(trigger);
        await flushMicrotasks();

        await user.tab();
        expect(screen.getByText('Action')).toHaveFocus();

        await user.tab();
        expect(screen.getByText('After menu')).toHaveFocus();
        expect(screen.queryByTestId('popup')).toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });

      it('returns focus to the trigger when no viewport focus guard is rendered', async () => {
        render(NavMenuRootHost, { scenario: 'no-viewport-guard' });

        const trigger = screen.getByText('Trigger');
        trigger.focus();
        await tick();
        await fireEvent.click(trigger);
        await flushMicrotasks();

        const guards = trigger.parentElement?.querySelectorAll('[data-base-ui-focus-guard]');
        const afterTriggerGuard = guards?.[1] as HTMLElement;
        afterTriggerGuard.focus();
        await tick();

        expect(trigger).toHaveFocus();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('returns to the last submenu item when shift+tabbing after tabbing out of it', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });
        const trigger = screen.getByTestId('trigger-1');

        trigger.focus();
        await tick();
        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.getByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveFocus();

        await user.tab();
        expect(screen.getByText('Link 1')).toHaveFocus();

        await user.tab();
        expect(screen.getByText('Link 2')).toHaveFocus();

        await user.tab();
        expect(screen.getByTestId('trigger-2')).toHaveFocus();

        await user.tab({ shift: true });
        expect(screen.getByText('Link 2')).toHaveFocus();
      });

      it('closes the menu when tabbing back out', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'basic', withOutsideButtons: true });
        const trigger = screen.getByTestId('trigger-1');

        trigger.focus();
        await tick();
        await fireEvent.click(trigger);
        await flushMicrotasks();

        expect(screen.getByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveFocus();

        await user.tab();
        expect(screen.getByText('Link 1')).toHaveFocus();

        await user.tab({ shift: true });
        await user.tab({ shift: true });

        expect(screen.queryByTestId('popup-1')).toBe(null);
      });
    });

    describe('nested popups', () => {
      it('keeps a hover-open menu open when pointerdown happens on a nested dialog trigger', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'nested-dialog' });
        const trigger = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const popup = screen.getByTestId('popup-1');
        const dialogTrigger = screen.getByTestId('dialog-trigger');

        await fireEvent.pointerDown(dialogTrigger, { pointerType: 'mouse' });
        await fireEvent.mouseLeave(popup);

        await user.click(dialogTrigger);

        expect(await screen.findByTestId('dialog-popup')).not.toBe(null);
        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('keeps the menu open when interacting with a nested dialog', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'nested-dialog' });
        const trigger = screen.getByTestId('trigger-1');

        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        const dialogTrigger = screen.getByTestId('dialog-trigger');
        await user.click(dialogTrigger);

        expect(await screen.findByTestId('dialog-popup')).not.toBe(null);

        await user.click(screen.getByTestId('dialog-button'));

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });

      it('keeps the menu open when interacting with a nested popover', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'nested-popover' });
        const trigger = screen.getByTestId('trigger-1');

        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        const popoverTrigger = screen.getByTestId('popover-trigger');
        await user.click(popoverTrigger);

        expect(await screen.findByTestId('popover-popup')).not.toBe(null);

        await user.click(screen.getByTestId('popover-button'));

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
    });

    describe('nested menus', () => {
      it('opens nested menu on hover and stays open when hovering over nested popup', async () => {
        render(NavMenuRootHost, { scenario: 'nested' });
        const trigger1 = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const popup1 = screen.getByTestId('popup-1');
        expect(popup1).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');

        const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');

        await fireEvent.mouseEnter(nestedTrigger1);
        await fireEvent.mouseMove(nestedTrigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const nestedPopup1 = screen.getByTestId('nested-popup-1');
        expect(nestedPopup1).not.toBe(null);
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.mouseEnter(nestedPopup1);
        await fireEvent.mouseMove(nestedPopup1);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(screen.queryByTestId('nested-popup-1')).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
      });

      it('handles inline nested menu without positioner/popup correctly', async () => {
        render(NavMenuRootHost, { scenario: 'inline-nested' });
        const trigger1 = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const popup1 = screen.getByTestId('popup-1');
        expect(popup1).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');

        const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');

        await fireEvent.mouseEnter(nestedTrigger1);
        await fireEvent.mouseMove(nestedTrigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const nestedPopup1 = screen.getByTestId('nested-popup-1');
        expect(nestedPopup1).not.toBe(null);
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.mouseEnter(nestedPopup1);
        await fireEvent.mouseMove(nestedPopup1);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(screen.queryByTestId('nested-popup-1')).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

        const nestedTrigger2 = within(popup1).getByTestId('nested-trigger-2');
        await fireEvent.mouseEnter(nestedTrigger2);
        await fireEvent.mouseMove(nestedTrigger2);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const nestedPopup2 = screen.getByTestId('nested-popup-2');
        expect(nestedPopup2).not.toBe(null);
        expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'false');
      });

      it('keeps parent menu open when hovering inline nested triggers without defaultValue', async () => {
        render(NavMenuRootHost, { scenario: 'inline-nested', nestedDefaultValue: null });
        const trigger1 = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const popup1 = screen.getByTestId('popup-1');
        const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'false');

        await fireEvent.mouseEnter(nestedTrigger1);
        await fireEvent.mouseMove(nestedTrigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByTestId('nested-popup-1')).not.toBe(null);
        expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

        const nestedTrigger2 = within(popup1).getByTestId('nested-trigger-2');
        await fireEvent.mouseEnter(nestedTrigger2);
        await fireEvent.mouseMove(nestedTrigger2);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(screen.queryByTestId('popup-1')).not.toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByTestId('nested-popup-2')).not.toBe(null);
        expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
      });

      it('closes the parent menu after a nested submenu closes on delayed hover-out', async () => {
        const closeDelay = 200;

        render(NavMenuRootHost, { scenario: 'nested', closeDelay });
        const trigger1 = screen.getByTestId('trigger-1');

        await fireEvent.mouseEnter(trigger1);
        await fireEvent.mouseMove(trigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const popup1 = screen.getByTestId('popup-1');
        const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
        const topLevelPositioner = screen.getByTestId('top-level-positioner');

        await fireEvent.mouseEnter(nestedTrigger1);
        await fireEvent.mouseMove(nestedTrigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const nestedPopup1 = screen.getByTestId('nested-popup-1');
        const nestedPositioner = screen.getByTestId('nested-positioner');
        expect(nestedPopup1).not.toBe(null);

        await fireEvent.mouseLeave(nestedTrigger1);
        await fireEvent.mouseLeave(nestedPositioner);
        await fireEvent.mouseLeave(topLevelPositioner);
        await vi.advanceTimersByTimeAsync(closeDelay);
        await flushMicrotasks();

        expect(screen.queryByTestId('nested-popup-1')).toBe(null);
        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
      });

      it('closes the parent menu when a nested link with closeOnClick is clicked', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'nested-close-on-click' });
        const trigger1 = screen.getByTestId('trigger-1');

        await user.click(trigger1);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });

        const popup1 = screen.getByTestId('popup-1');
        const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');

        await fireEvent.mouseEnter(nestedTrigger1);
        await fireEvent.mouseMove(nestedTrigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        expect(screen.queryByTestId('nested-popup-1')).not.toBe(null);

        const nestedLink = screen.getByTestId('nested-link-1');
        await user.click(nestedLink);

        await waitFor(() => {
          expect(screen.queryByTestId('nested-popup-1')).toBe(null);
        });
        expect(screen.queryByTestId('popup-1')).toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
      });

      it('calls onValueChange on the parent root when nested closeOnClick link is clicked', async () => {
        const user = setupUser();
        const onValueChange = vi.fn();
        render(NavMenuRootHost, { scenario: 'nested-close-on-click', onValueChange });
        const trigger1 = screen.getByTestId('trigger-1');

        await user.click(trigger1);

        await waitFor(() => {
          expect(screen.queryByTestId('popup-1')).not.toBe(null);
        });

        const popup1 = screen.getByTestId('popup-1');
        const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');

        await fireEvent.mouseEnter(nestedTrigger1);
        await fireEvent.mouseMove(nestedTrigger1);
        await vi.advanceTimersByTimeAsync(OPEN_DELAY);
        await flushMicrotasks();

        const nestedLink = screen.getByTestId('nested-link-1');
        await user.click(nestedLink);

        await waitFor(() => {
          expect(onValueChange.mock.lastCall?.[0]).toBe(null);
        });
      });

      it('closes all levels when a deeply nested link with closeOnClick is clicked', async () => {
        const user = setupUser();
        render(NavMenuRootHost, { scenario: 'deeply-nested-close-on-click' });
        const trigger1 = screen.getByTestId('trigger-1');

        await user.click(trigger1);

        await waitFor(() => {
          expect(screen.queryByTestId('content-1')).not.toBe(null);
        });

        expect(screen.queryByTestId('level2-content-1')).not.toBe(null);
        expect(screen.queryByTestId('level3-content-1')).not.toBe(null);

        const level3Link = screen.getByTestId('level3-link-1');
        await user.click(level3Link);

        await waitFor(() => {
          expect(screen.queryByTestId('level3-content-1')).toBe(null);
        });
        expect(screen.queryByTestId('level2-content-1')).toBe(null);
        expect(screen.queryByTestId('content-1')).toBe(null);
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
      });

      describe('inline nested viewport', () => {
        it('renders viewport content correctly for inline nested menu', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');
          expect(popup1).not.toBe(null);

          const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

          const nestedPopup1 = screen.getByTestId('nested-popup-1');
          expect(nestedPopup1).not.toBe(null);
          expect(screen.getByText('Nested Link 1')).not.toBe(null);
        });

        it('switches content in viewport when hovering different nested triggers', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');
          const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
          const nestedTrigger2 = within(popup1).getByTestId('nested-trigger-2');

          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('nested-popup-1')).not.toBe(null);

          await fireEvent.mouseEnter(nestedTrigger2);
          await fireEvent.mouseMove(nestedTrigger2);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'false');
          expect(screen.getByTestId('nested-popup-2')).not.toBe(null);
          expect(screen.queryByTestId('nested-popup-1')).toBe(null);

          await fireEvent.mouseEnter(nestedTrigger1);
          await fireEvent.mouseMove(nestedTrigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'false');
          expect(screen.getByTestId('nested-popup-1')).not.toBe(null);
          expect(screen.queryByTestId('nested-popup-2')).toBe(null);
        });

        it('scopes inline safePolygon pointer events to the submenu list while traversing to the viewport', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const nestedList = screen.getByTestId('inline-nested-list');
          const nestedTrigger1 = screen.getByTestId('nested-trigger-1');
          const nestedViewport = screen.getByTestId('inline-nested-viewport');

          mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
          mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });
          await fireEvent.mouseEnter(nestedTrigger1);

          expect(nestedList.style.pointerEvents).toBe('none');

          await fireEvent.mouseLeave(nestedTrigger1, {
            clientX: 98,
            clientY: 60,
          });

          expect(nestedList.style.pointerEvents).toBe('none');
          expect(document.body.style.pointerEvents).toBe('');

          await fireEvent.mouseMove(document, { clientX: 150, clientY: 80 });
          await flushMicrotasks();

          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('nested-popup-1')).not.toBe(null);
          expect(nestedList.style.pointerEvents).toBe('none');

          await fireEvent.mouseEnter(nestedViewport);
          await flushMicrotasks();

          expect(nestedList.style.pointerEvents).toBe('');
        });

        it.each([
          [
            'right',
            { x: 0, y: 0, width: 100, height: 100 },
            { x: 120, y: 0, width: 100, height: 100 },
            { clientX: 100, clientY: 50 },
            { clientX: 110, clientY: 50 },
          ],
          [
            'left',
            { x: 0, y: 0, width: 100, height: 100 },
            { x: -120, y: 0, width: 100, height: 100 },
            { clientX: 0, clientY: 50 },
            { clientX: -10, clientY: 50 },
          ],
          [
            'bottom',
            { x: 0, y: 0, width: 100, height: 100 },
            { x: 0, y: 120, width: 100, height: 100 },
            { clientX: 50, clientY: 100 },
            { clientX: 50, clientY: 110 },
          ],
          [
            'top',
            { x: 0, y: 0, width: 100, height: 100 },
            { x: 0, y: -120, width: 100, height: 100 },
            { clientX: 50, clientY: 0 },
            { clientX: 50, clientY: -10 },
          ],
        ] as const)(
          'keeps an inline submenu open while traversing toward a viewport on the %s',
          async (_placement, triggerRect, viewportRect, leavePoint, traversePoint) => {
            render(NavMenuRootHost, { scenario: 'inline-nested', nestedDefaultValue: null });
            const trigger = screen.getByTestId('trigger-1');
            await fireEvent.mouseEnter(trigger);
            await fireEvent.mouseMove(trigger);
            await vi.advanceTimersByTimeAsync(OPEN_DELAY);
            await flushMicrotasks();

            const nestedTrigger = screen.getByTestId('nested-trigger-1');
            const nestedViewport = screen.getByTestId('inline-nested-viewport');
            const nestedList = screen.getByTestId('inline-nested-list');
            mockBoundingClientRect(nestedTrigger, triggerRect);
            mockBoundingClientRect(nestedViewport, viewportRect);

            await fireEvent.mouseEnter(nestedTrigger);
            await fireEvent.mouseMove(nestedTrigger);
            await vi.advanceTimersByTimeAsync(OPEN_DELAY);
            await flushMicrotasks();

            expect(nestedTrigger).toHaveAttribute('aria-expanded', 'true');
            expect(nestedList.style.pointerEvents).toBe('none');
            await fireEvent.mouseLeave(nestedTrigger, leavePoint);
            await fireEvent.mouseMove(document, traversePoint);
            expect(nestedList.style.pointerEvents).toBe('none');
            await vi.advanceTimersByTimeAsync(50);
            await flushMicrotasks();

            expect(nestedTrigger).toHaveAttribute('aria-expanded', 'true');
            expect(screen.queryByTestId('nested-popup-1')).not.toBe(null);
          },
        );

        it('clears inline safePolygon pointer events when the pointer leaves the traversal path', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const nestedList = screen.getByTestId('inline-nested-list');
          const nestedTrigger1 = screen.getByTestId('nested-trigger-1');
          const nestedViewport = screen.getByTestId('inline-nested-viewport');

          mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
          mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });
          await fireEvent.mouseEnter(nestedTrigger1);

          expect(nestedList.style.pointerEvents).toBe('none');

          await fireEvent.mouseLeave(nestedTrigger1, {
            clientX: 98,
            clientY: 60,
          });
          expect(nestedList.style.pointerEvents).toBe('none');

          await fireEvent.mouseMove(document, { clientX: 40, clientY: 220 });
          await flushMicrotasks();

          expect(nestedList.style.pointerEvents).toBe('');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('nested-popup-1')).not.toBe(null);
        });

        it('keeps inline safePolygon pointer events when returning to the original trigger before traversing again', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const nestedList = screen.getByTestId('inline-nested-list');
          const nestedTrigger1 = screen.getByTestId('nested-trigger-1');
          const nestedTrigger2 = screen.getByTestId('nested-trigger-2');
          const nestedViewport = screen.getByTestId('inline-nested-viewport');

          mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
          mockBoundingClientRect(nestedTrigger2, { x: 0, y: 100, width: 100, height: 40 });
          mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });

          await fireEvent.mouseEnter(nestedTrigger1);
          await fireEvent.mouseLeave(nestedTrigger1, {
            clientX: 98,
            clientY: 60,
          });
          await fireEvent.mouseMove(document, { clientX: 150, clientY: 80 });
          await flushMicrotasks();
          await fireEvent.mouseEnter(nestedViewport);
          await flushMicrotasks();

          await fireEvent.mouseEnter(nestedTrigger2);
          await fireEvent.mouseMove(nestedTrigger2);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          await fireEvent.mouseEnter(nestedTrigger1);
          await fireEvent.mouseMove(nestedTrigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          expect(nestedList.style.pointerEvents).toBe('none');

          await fireEvent.mouseLeave(nestedTrigger1, {
            clientX: 98,
            clientY: 60,
          });
          await fireEvent.mouseMove(document, { clientX: 150, clientY: 80 });
          await flushMicrotasks();

          expect(nestedList.style.pointerEvents).toBe('none');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'false');
          expect(screen.getByTestId('nested-popup-1')).not.toBe(null);
          expect(screen.queryByTestId('nested-popup-2')).toBe(null);
        });

        it('closes inline nested viewport when parent menu closes', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');
          expect(popup1).not.toBe(null);

          const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('nested-popup-1')).not.toBe(null);

          await fireEvent.mouseLeave(trigger1);
          await fireEvent.mouseLeave(popup1);
          await vi.advanceTimersByTimeAsync(50);
          await flushMicrotasks();

          expect(screen.queryByTestId('popup-1')).toBe(null);
          expect(screen.queryByTestId('nested-popup-1')).toBe(null);
          expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        });

        it('maintains inline viewport state when hovering between triggers and content', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.mouseEnter(trigger1);
          await fireEvent.mouseMove(trigger1);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');

          const nestedTrigger2 = within(popup1).getByTestId('nested-trigger-2');
          await fireEvent.mouseEnter(nestedTrigger2);
          await fireEvent.mouseMove(nestedTrigger2);
          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await flushMicrotasks();

          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
          const nestedPopup2 = screen.getByTestId('nested-popup-2');
          expect(nestedPopup2).not.toBe(null);

          await fireEvent.mouseEnter(nestedPopup2);
          await fireEvent.mouseMove(nestedPopup2);
          await flushMicrotasks();

          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('nested-popup-2')).not.toBe(null);

          await fireEvent.mouseEnter(nestedTrigger2);
          await fireEvent.mouseMove(nestedTrigger2);
          await flushMicrotasks();

          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('nested-popup-2')).not.toBe(null);
        });

        it('handles click interactions on inline nested menu triggers', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');
          expect(popup1).not.toBe(null);

          const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

          const nestedTrigger2 = within(popup1).getByTestId('nested-trigger-2');
          await fireEvent.click(nestedTrigger2);
          await flushMicrotasks();

          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'false');
          expect(screen.getByTestId('nested-popup-2')).not.toBe(null);
          expect(screen.queryByTestId('nested-popup-1')).toBe(null);

          await fireEvent.click(nestedTrigger2);
          await flushMicrotasks();

          expect(nestedTrigger2).toHaveAttribute('aria-expanded', 'true');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'false');
          expect(screen.queryByTestId('nested-popup-2')).not.toBe(null);
          expect(screen.queryByTestId('nested-popup-1')).toBe(null);
        });

        it('adds popup-open data attributes to the active icon', () => {
          render(NavMenuRootHost, { scenario: 'icon-popup-open' });

          expect(screen.getByTestId('icon-1')).toHaveAttribute('data-popup-open');
          expect(screen.getByTestId('icon-2')).not.toHaveAttribute('data-popup-open');
        });

        it.each(falsyNavigationMenuValueCases)(
          'treats a falsy value (%s) as open for inline nested trigger interactions',
          async (_label, itemValue) => {
            render(NavMenuRootHost, {
              scenario: 'inline-nested',
              nestedDefaultValue: itemValue,
              nestedItem1Value: itemValue,
            });
            const trigger1 = screen.getByTestId('trigger-1');

            await fireEvent.click(trigger1);
            await flushMicrotasks();

            const popup1 = screen.getByTestId('popup-1');
            const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
            expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
            expect(screen.queryByTestId('nested-popup-1')).not.toBe(null);

            await fireEvent.click(nestedTrigger1);
            await flushMicrotasks();

            expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');
            expect(screen.queryByTestId('nested-popup-1')).not.toBe(null);
          },
        );

        it('propagates a nested close with a falsy open value to the parent root', async () => {
          render(NavMenuRootHost, {
            scenario: 'inline-nested',
            nestedDefaultValue: false,
            nestedItem1Value: false,
            nestedLinkCloseOnClick: true,
          });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');
          const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
          expect(nestedTrigger1).toHaveAttribute('aria-expanded', 'true');

          await fireEvent.click(screen.getByText('Nested Link 1'));
          await flushMicrotasks();

          expect(trigger1).toHaveAttribute('aria-expanded', 'false');
          expect(screen.queryByTestId('popup-1')).toBe(null);
        });

        it('allows arrow key navigation to submenu triggers', async () => {
          const user = setupUser();
          render(NavMenuRootHost, { scenario: 'inline-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          const popup1 = screen.getByTestId('popup-1');
          expect(popup1).not.toBe(null);

          const link1 = screen.getByText('Link 1');
          link1.focus();
          await tick();

          await user.keyboard('{ArrowDown}');

          const nestedTrigger1 = within(popup1).getByTestId('nested-trigger-1');
          expect(nestedTrigger1).toHaveFocus();

          await user.keyboard('{ArrowDown}');

          const nestedTrigger2 = within(popup1).getByTestId('nested-trigger-2');
          expect(nestedTrigger2).toHaveFocus();

          await user.keyboard('{ArrowUp}');
          expect(nestedTrigger1).toHaveFocus();

          await user.keyboard('{ArrowUp}');
          expect(link1).toHaveFocus();
        });

        it('allows arrow key navigation with 3+ levels of nesting', async () => {
          const user = setupUser();
          render(NavMenuRootHost, { scenario: 'deeply-nested' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          const content1 = screen.getByTestId('content-1');
          expect(content1).not.toBe(null);

          const link1 = screen.getByTestId('link-1');
          link1.focus();
          await tick();

          await user.keyboard('{ArrowDown}');
          const level2Trigger1 = screen.getByTestId('level2-trigger-1');
          expect(level2Trigger1).toHaveFocus();

          await user.keyboard('{ArrowDown}');
          const level2Trigger2 = screen.getByTestId('level2-trigger-2');
          expect(level2Trigger2).toHaveFocus();

          await user.keyboard('{ArrowUp}');
          expect(level2Trigger1).toHaveFocus();

          await user.keyboard('{ArrowUp}');
          expect(link1).toHaveFocus();

          const level2Content1 = screen.getByTestId('level2-content-1');
          const level2Link1 = within(level2Content1).getByTestId('level2-link-1');
          level2Link1.focus();
          await tick();

          await user.keyboard('{ArrowDown}');
          const level3Trigger1 = screen.getByTestId('level3-trigger-1');
          expect(level3Trigger1).toHaveFocus();

          await user.keyboard('{ArrowDown}');
          const level3Trigger2 = screen.getByTestId('level3-trigger-2');
          expect(level3Trigger2).toHaveFocus();

          await user.keyboard('{ArrowUp}');
          expect(level3Trigger1).toHaveFocus();

          await user.keyboard('{ArrowUp}');
          expect(level2Link1).toHaveFocus();
        });

        it('updates popup sizing when inline nested content is inserted while active', async () => {
          const originalResizeObserver = globalThis.ResizeObserver;
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          if (typeof originalResizeObserver === 'function') {
            globalThis.ResizeObserver = undefined as unknown as typeof ResizeObserver;
          }

          try {
            render(NavMenuRootHost, { scenario: 'inline-nested-dynamic' });
            const trigger1 = screen.getByTestId('trigger-1');

            await fireEvent.click(trigger1);
            await flushMicrotasks();

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const animations = mockAnimations(popupRoot);

            const popupWidth = 250;
            let popupHeight = 120;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeight,
            });

            popupHeight = 220;
            animations.start();
            await fireEvent.click(screen.getByTestId('insert-content'));
            await flushMicrotasks();

            expect(screen.getByTestId('extra-content')).not.toBe(null);
            await waitFor(() => {
              expect(
                parseInt(getComputedStyle(positioner).getPropertyValue('--positioner-height'), 10),
              ).toBe(220);
            });

            await animations.finish();
            await flushMicrotasks();

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
                popupWidth: 'auto',
                popupHeight: 'auto',
                positionerWidth: '250px',
                positionerHeight: '220px',
              });
            });
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
            if (typeof originalResizeObserver === 'function') {
              globalThis.ResizeObserver = originalResizeObserver;
            }
          }
        });

        it('does not animate popup sizing when nested default content mounts during opening', async () => {
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          try {
            render(NavMenuRootHost, { scenario: 'inline-nested' });
            const trigger1 = screen.getByTestId('trigger-1');

            await fireEvent.click(trigger1);

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');

            const popupHeightValues = [120, 220];
            const popupWidth = 250;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => {
                const nextHeight = popupHeightValues.shift();
                if (nextHeight != null) {
                  popupHeight = nextHeight;
                }
                return popupHeight;
              },
            });

            await flushMicrotasks();

            expect(screen.getByTestId('nested-popup-1')).not.toBe(null);
            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
                popupWidth: 'auto',
                popupHeight: 'auto',
                positionerWidth: '250px',
                positionerHeight: '220px',
              });
            });
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
          }
        });

        it('does not animate popup sizing when kept nested default content first moves into the portal', async () => {
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          let setPopupPropertySpy: ReturnType<typeof vi.spyOn> | undefined;

          try {
            render(NavMenuRootHost, { scenario: 'inline-nested', keepMountedContent: true });
            const trigger1 = screen.getByTestId('trigger-1');

            void fireEvent.click(trigger1);

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');

            setPopupPropertySpy = vi.spyOn(popupRoot.style, 'setProperty');

            const popupHeightValues = [120, 220];
            const popupWidth = 250;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => {
                const nextHeight = popupHeightValues.shift();
                if (nextHeight != null) {
                  popupHeight = nextHeight;
                }
                return popupHeight;
              },
            });

            await flushMicrotasks();

            expect(screen.getByTestId('nested-popup-1')).not.toHaveAttribute('hidden');
            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
                popupWidth: 'auto',
                popupHeight: 'auto',
                positionerWidth: '250px',
                positionerHeight: '220px',
              });
            });

            const popupSetPropertyCalls = setPopupPropertySpy.mock.calls as Array<
              [property: string, value: string, priority?: string]
            >;
            const fixedPopupHeightCalls = popupSetPropertyCalls
              .filter((call) => call[0] === '--popup-height')
              .map((call) => call[1])
              .filter((value) => value !== 'auto' && value !== '0px');

            expect(fixedPopupHeightCalls.length).toBeGreaterThan(0);
            expect(fixedPopupHeightCalls.every((value) => value === '220px')).toBe(true);
          } finally {
            setPopupPropertySpy?.mockRestore();
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
          }
        });

        it('updates popup sizing when switching kept inline nested content', async () => {
          const restoreResizeObserver = mockResizeObserver();
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          try {
            render(NavMenuRootHost, { scenario: 'inline-nested', keepMountedContent: true });
            const trigger1 = screen.getByTestId('trigger-1');

            await fireEvent.click(trigger1);
            await flushMicrotasks();

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const animations = mockAnimations(popupRoot);

            const popupWidth = 250;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeight,
            });

            primeOpenPopupSize(popupRoot, positioner, 250, 220);

            popupHeight = 300;
            animations.start();
            await fireEvent.click(screen.getByTestId('nested-trigger-2'));
            await flushMicrotasks();

            expect(screen.getByTestId('nested-popup-2')).not.toHaveAttribute('hidden');
            await waitFor(() => {
              expect(screen.getByTestId('nested-popup-1')).toHaveAttribute('hidden');
            });
            await waitFor(() => {
              expect(
                parseInt(getComputedStyle(positioner).getPropertyValue('--positioner-height'), 10),
              ).toBe(300);
            });

            await animations.finish();
            await flushMicrotasks();

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
                popupWidth: 'auto',
                popupHeight: 'auto',
                positionerWidth: '250px',
                positionerHeight: '300px',
              });
            });
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
            restoreResizeObserver();
          }
        });

        it('updates popup sizing when a kept nested content hidden attribute changes', async () => {
          const restoreResizeObserver = mockResizeObserver();
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          try {
            render(NavMenuRootHost, { scenario: 'inline-nested', keepMountedContent: true });
            const trigger1 = screen.getByTestId('trigger-1');

            await fireEvent.click(trigger1);
            await flushMicrotasks();

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');

            const popupWidth = 250;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeight,
            });

            primeOpenPopupSize(popupRoot, positioner, 250, 220);

            popupHeight = 300;

            screen.getByTestId('nested-popup-1').setAttribute('hidden', '');
            await flushMicrotasks();

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toMatchObject({
                positionerWidth: '250px',
                positionerHeight: '300px',
              });
            });
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
            restoreResizeObserver();
          }
        });

        it('keeps inline mutation resize interruptible when content updates again mid-transition', async () => {
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          try {
            render(NavMenuRootHost, {
              scenario: 'inline-nested-dynamic',
              initialContentStage: 1,
            });
            const trigger1 = screen.getByTestId('trigger-1');

            await fireEvent.click(trigger1);
            await flushMicrotasks();

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const animations = mockAnimations(popupRoot);

            const popupWidth = 250;
            const popupHeightValues = [190, 260];
            let popupHeight = 260;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => {
                const nextHeight = popupHeightValues.shift();
                if (nextHeight != null) {
                  popupHeight = nextHeight;
                }
                return popupHeight;
              },
            });

            popupRoot.style.setProperty('--popup-width', '250px');
            popupRoot.style.setProperty('--popup-height', '220px');
            positioner.style.setProperty('--positioner-width', '250px');
            positioner.style.setProperty('--positioner-height', '220px');

            const setPropertySpy = vi.spyOn(positioner.style, 'setProperty');

            animations.start();
            await fireEvent.click(screen.getByTestId('insert-content'));
            await flushMicrotasks();

            expect(screen.getByTestId('extra-content-2')).not.toBe(null);
            expect(
              setPropertySpy.mock.calls.some(
                (call) => call[0] === '--positioner-height' && call[1] === '190px',
              ),
            ).toBe(true);

            await animations.finish();
            await flushMicrotasks();

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toMatchObject({
                popupHeight: 'auto',
                positionerHeight: '260px',
              });
            });

            setPropertySpy.mockRestore();
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
          }
        });

        it('preserves the current size when an interrupted mutation temporarily measures zero', async () => {
          const originalResizeObserver = globalThis.ResizeObserver;
          globalThis.ResizeObserver = undefined as unknown as typeof ResizeObserver;

          try {
            render(NavMenuRootHost, {
              scenario: 'inline-nested-dynamic',
              initialContentStage: 1,
            });
            await fireEvent.click(screen.getByTestId('trigger-1'));
            await flushMicrotasks();

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const popupWidths = [250, 0];
            const popupHeights = [220, 0];

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidths.shift() ?? 0,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeights.shift() ?? 0,
            });

            popupRoot.style.setProperty('--popup-width', '250px');
            popupRoot.style.setProperty('--popup-height', '220px');
            positioner.style.setProperty('--positioner-width', '250px');
            positioner.style.setProperty('--positioner-height', '220px');

            await fireEvent.click(screen.getByTestId('insert-content'));
            await flushMicrotasks();

            await waitFor(() => {
              expect(popupRoot.style.getPropertyValue('--popup-width')).toBe('auto');
            });
            await waitFor(() => {
              expect(popupRoot.style.getPropertyValue('--popup-height')).toBe('auto');
            });

            expect(positioner.style.getPropertyValue('--positioner-width')).toBe('250px');
            expect(positioner.style.getPropertyValue('--positioner-height')).toBe('220px');
          } finally {
            globalThis.ResizeObserver = originalResizeObserver;
          }
        });

        it('updates popup sizing when the window is resized while the popup is open', async () => {
          const restoreResizeObserver = mockResizeObserver();

          try {
            render(NavMenuRootHost, { scenario: 'keep-mounted-content' });

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');

            let popupWidth = 675;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeight,
            });

            popupRoot.style.setProperty('--popup-width', 'auto');
            popupRoot.style.setProperty('--popup-height', 'auto');
            positioner.style.setProperty('--positioner-width', '675px');
            positioner.style.setProperty('--positioner-height', '220px');

            popupWidth = 500;
            popupHeight = 180;

            fireEvent(window, new Event('resize'));
            expect(positioner).toHaveAttribute('data-instant');

            await vi.advanceTimersByTimeAsync(0);
            await flushMicrotasks();
            expect(positioner).toHaveAttribute('data-instant');

            await vi.advanceTimersByTimeAsync(100);
            await flushMicrotasks();
            expect(positioner).not.toHaveAttribute('data-instant');

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
                popupWidth: 'auto',
                popupHeight: 'auto',
                positionerWidth: '500px',
                positionerHeight: '180px',
              });
            });
          } finally {
            restoreResizeObserver();
          }
        });

        it('updates popup sizing immediately when switching to a keepMounted trigger', async () => {
          const restoreResizeObserver = mockResizeObserver();
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          try {
            render(NavMenuRootHost, { scenario: 'keep-mounted-content' });

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const animations = mockAnimations(popupRoot);

            let popupWidth = 675;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeight,
            });

            popupRoot.style.setProperty('--popup-width', 'auto');
            popupRoot.style.setProperty('--popup-height', 'auto');
            positioner.style.setProperty('--positioner-width', '675px');
            positioner.style.setProperty('--positioner-height', '220px');

            popupWidth = 500;
            popupHeight = 180;
            animations.start();
            await fireEvent.click(screen.getByTestId('trigger-learn'));
            await flushMicrotasks();

            expect(positioner.style.getPropertyValue('--positioner-width')).toBe('500px');
            expect(positioner.style.getPropertyValue('--positioner-height')).toBe('180px');

            await animations.finish();
            await flushMicrotasks();

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
                popupWidth: 'auto',
                popupHeight: 'auto',
                positionerWidth: '500px',
                positionerHeight: '180px',
              });
            });
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
            restoreResizeObserver();
          }
        });

        it('ignores the initial open size reset once a trigger switch has started', async () => {
          const restoreResizeObserver = mockResizeObserver();
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          try {
            function waitForAnimationFrame() {
              return new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                  resolve();
                });
              });
            }

            render(NavMenuRootHost, { scenario: 'keep-mounted-content-closed' });

            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const animations = mockAnimations(popupRoot);

            async function waitForSettledAnimations() {
              await flushMicrotasks();
              await waitForAnimationFrame();
              await waitForAnimationFrame();
            }

            async function finishAnimation(animation: Parameters<typeof animations.finish>[0]) {
              await animations.finish(animation);
              await flushMicrotasks();
              await waitForAnimationFrame();
              await waitForAnimationFrame();
            }

            let popupWidth = 675;
            let popupHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => popupWidth,
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => popupHeight,
            });

            const openAnimation = animations.start();
            await fireEvent.click(screen.getByTestId('trigger-product'));
            await waitForSettledAnimations();

            popupWidth = 500;
            popupHeight = 180;

            const switchAnimation = animations.start();
            await fireEvent.click(screen.getByTestId('trigger-learn'));
            await waitForSettledAnimations();

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toMatchObject({
                positionerWidth: '500px',
                positionerHeight: '180px',
              });
            });

            await finishAnimation(openAnimation);

            expect(popupRoot.style.getPropertyValue('--popup-width')).toBe('500px');
            expect(popupRoot.style.getPropertyValue('--popup-height')).toBe('180px');

            await finishAnimation(switchAnimation);

            await waitFor(() => {
              expect(getPopupSizeVars(popupRoot, positioner)).toMatchObject({
                popupWidth: 'auto',
                popupHeight: 'auto',
              });
            });
          } finally {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
            restoreResizeObserver();
          }
        });

        it('seeds the popup width from the exiting panel when reopening after hovering a top-level link', async () => {
          const previousAnimationsDisabled = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

          let popupWidthSpy: ReturnType<typeof vi.spyOn> | undefined;

          try {
            function waitForAnimationFrame() {
              return new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                  resolve();
                });
              });
            }

            render(NavMenuRootHost, { scenario: 'top-level-link-scoped-animation' });

            const triggerProduct = screen.getByTestId('trigger-product');
            const triggerLearn = screen.getByTestId('trigger-learn');
            const topLevelLink = screen.getByTestId('top-level-link');
            const popupRoot = screen.getByTestId('popup-root');
            const positioner = screen.getByTestId('positioner');
            const animations = mockAnimations(popupRoot);

            let nextPanelWidth = 675;
            let nextPanelHeight = 220;

            Object.defineProperty(popupRoot, 'offsetWidth', {
              configurable: true,
              get: () => {
                const fixedWidth = popupRoot.style.getPropertyValue('--popup-width');
                return fixedWidth && fixedWidth !== 'auto'
                  ? parseInt(fixedWidth, 10)
                  : nextPanelWidth;
              },
            });
            Object.defineProperty(popupRoot, 'offsetHeight', {
              configurable: true,
              get: () => {
                const fixedHeight = popupRoot.style.getPropertyValue('--popup-height');
                return fixedHeight && fixedHeight !== 'auto'
                  ? parseInt(fixedHeight, 10)
                  : nextPanelHeight;
              },
            });

            const openAnimation = animations.start();
            await fireEvent.mouseEnter(triggerProduct);
            await fireEvent.mouseMove(triggerProduct);
            await vi.advanceTimersByTimeAsync(OPEN_DELAY);
            await flushMicrotasks();

            await animations.finish(openAnimation);
            await flushMicrotasks();

            await waitFor(() => {
              expect(popupRoot.style.getPropertyValue('--popup-width')).toBe('auto');
            });
            expect(triggerProduct).toHaveAttribute('aria-expanded', 'true');

            const productContent = screen
              .getByText('Product panel')
              .closest('.test-navigation-menu-content') as HTMLElement;
            const productContentAnimations = mockAnimations(productContent);
            const productContentCloseAnimation = productContentAnimations.start();

            const closeAnimation = animations.start();
            await fireEvent.mouseLeave(triggerProduct, { relatedTarget: topLevelLink });
            await fireEvent.mouseEnter(topLevelLink);
            await fireEvent.mouseMove(topLevelLink);
            await vi.advanceTimersByTimeAsync(OPEN_DELAY);
            await flushMicrotasks();

            await waitFor(() => {
              expect(triggerProduct).toHaveAttribute('aria-expanded', 'false');
            });

            nextPanelWidth = 500;
            nextPanelHeight = 180;
            popupWidthSpy = vi.spyOn(popupRoot.style, 'setProperty');

            const reopenAnimation = animations.start();
            await fireEvent.mouseEnter(triggerLearn);
            await fireEvent.mouseMove(triggerLearn);
            await vi.advanceTimersByTimeAsync(OPEN_DELAY);
            await flushMicrotasks();

            await waitForAnimationFrame();
            await flushMicrotasks();

            const popupWidthCalls = (
              popupWidthSpy.mock.calls as Array<
                [property: string, value: string, priority?: string]
              >
            )
              .filter((call) => call[0] === '--popup-width')
              .map((call) => call[1]);
            const exitingWidthIndex = popupWidthCalls.indexOf('675px');
            const reopeningWidthIndex = popupWidthCalls.lastIndexOf('500px');

            expect(triggerLearn).toHaveAttribute('aria-expanded', 'true');
            expect(positioner.style.getPropertyValue('--positioner-width')).toBe('500px');
            expect(exitingWidthIndex).toBeGreaterThan(-1);
            expect(reopeningWidthIndex).toBeGreaterThan(exitingWidthIndex);

            await productContentAnimations.finish(productContentCloseAnimation);
            await animations.finish(closeAnimation);
            await animations.finish(reopenAnimation);
            await flushMicrotasks();
          } finally {
            popupWidthSpy?.mockRestore();
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = previousAnimationsDisabled;
          }
        });

        it('does not collapse auto-sized popup to zero on close if measurement temporarily returns 0', async () => {
          render(NavMenuRootHost, { scenario: 'inline-nested-dynamic' });
          const trigger1 = screen.getByTestId('trigger-1');

          await fireEvent.click(trigger1);
          await flushMicrotasks();

          const popupRoot = screen.getByTestId('popup-root');
          const positioner = screen.getByTestId('positioner');

          primeOpenPopupSize(popupRoot, positioner, 250, 120);

          Object.defineProperty(popupRoot, 'offsetWidth', {
            configurable: true,
            get: () => (screen.queryByTestId('popup-1')?.hasAttribute('data-open') ? 250 : 0),
          });
          Object.defineProperty(popupRoot, 'offsetHeight', {
            configurable: true,
            get: () => (screen.queryByTestId('popup-1')?.hasAttribute('data-open') ? 120 : 0),
          });
          Object.defineProperty(positioner, 'offsetWidth', {
            configurable: true,
            get: () => 0,
          });
          Object.defineProperty(positioner, 'offsetHeight', {
            configurable: true,
            get: () => 0,
          });

          await fireEvent.blur(trigger1, { relatedTarget: document.body });
          await flushMicrotasks();

          expect(popupRoot.style.getPropertyValue('--popup-width')).toBe('250px');
          expect(popupRoot.style.getPropertyValue('--popup-height')).toBe('120px');
          expect(positioner.style.getPropertyValue('--positioner-width')).toBe('250px');
          expect(positioner.style.getPropertyValue('--positioner-height')).toBe('120px');
        });

        it('tabs from the last link of the last nested panel to the next top-level trigger', async () => {
          const user = setupUser();
          render(NavMenuRootHost, { scenario: 'inline-nested-tab-forward' });
          const trigger1 = screen.getByTestId('trigger-1');

          await user.click(trigger1);
          await flushMicrotasks();

          const nestedLastLink = screen.getByTestId('nested-last-link');
          nestedLastLink.focus();
          await tick();
          expect(nestedLastLink).toHaveFocus();

          await user.tab();

          expect(screen.getByTestId('trigger-2')).toHaveFocus();
          expect(screen.getByTestId('nested-popup-2')).not.toBe(null);
          expect(screen.getByTestId('nested-trigger-2')).toHaveAttribute('aria-expanded', 'true');
        });

        it('tabs between nested triggers and links without opening inactive panels', async () => {
          const user = setupUser();
          render(NavMenuRootHost, { scenario: 'inline-nested-tab-flow' });
          const triggerProduct = screen.getByTestId('trigger-product');

          await user.click(triggerProduct);
          await flushMicrotasks();

          const nestedDevelopersTrigger = screen.getByTestId('nested-trigger-developers');
          nestedDevelopersTrigger.focus();
          await tick();
          expect(nestedDevelopersTrigger).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-link-get-started')).toHaveFocus();

          await user.tab({ shift: true });
          expect(nestedDevelopersTrigger).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-link-get-started')).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-link-composition')).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-trigger-design-systems')).toHaveFocus();
          expect(screen.queryByTestId('nested-popup-design-systems')).toBe(null);

          await user.tab();
          expect(screen.getByText('Engineering Leads')).toHaveFocus();
        });

        it('returns to the last inline submenu item when shift+tabbing after leaving it', async () => {
          const user = setupUser();
          render(NavMenuRootHost, { scenario: 'inline-nested-tab-flow' });
          const triggerProduct = screen.getByTestId('trigger-product');

          await user.click(triggerProduct);
          await flushMicrotasks();

          await user.tab();
          expect(screen.getByTestId('nested-trigger-developers')).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-link-get-started')).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-link-composition')).toHaveFocus();

          await user.tab();
          expect(screen.getByTestId('nested-trigger-design-systems')).toHaveFocus();

          await user.tab({ shift: true });
          expect(screen.getByTestId('nested-link-composition')).toHaveFocus();
        });
      });
    });
  });
});

describe('initial open', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('suppresses the positioner transition for the first frame while initially open', async () => {
    render(NavMenuRootHost, { scenario: 'basic', defaultValue: 'item-1' });

    const positioner = screen.getByTestId('top-level-positioner');
    expect(positioner).toHaveAttribute('data-instant');

    await vi.advanceTimersByTimeAsync(0);
    await flushMicrotasks();
    expect(positioner).not.toHaveAttribute('data-instant');
  });
});

describe('inside another popup (#6424)', () => {
  it.each([
    { name: 'Popover', container: 'popover' as const },
    { name: 'PreviewCard', container: 'preview-card' as const },
  ])(
    'renders a navigation landmark with working links inside $name',
    async ({ container }) => {
      const onLinkClick = vi.fn((event: MouseEvent) => event.preventDefault());
      const user = userEvent.setup();
      render(NavMenuInsidePopupHost, { container, onLinkClick });

      const nav = screen.getByRole('navigation');
      expect(nav.tagName).toBe('NAV');
      const link = within(nav).getByRole('link', { name: 'Destination' });
      expect(link).toHaveAttribute('href', '#destination');
      await user.click(link);
      expect(onLinkClick).toHaveBeenCalledTimes(1);
    },
  );

  it('still renders a nested NavigationMenu as a div', async () => {
    render(NavMenuInsidePopupHost, { container: 'nested-nav-menu' });

    const popup1 = screen.getByTestId('popup-1');
    expect(within(popup1).getByTestId('nested-root').tagName).toBe('DIV');
  });
});
