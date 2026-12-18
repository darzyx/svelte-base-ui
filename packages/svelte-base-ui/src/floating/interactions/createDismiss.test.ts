import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { flushSync } from 'svelte';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { normalizeProp, type FloatingRootStore } from '../index.js';
import CreateDismissBasicHost from '../__fixtures__/CreateDismissBasicHost.svelte';
import CreateDismissScenariosHost from '../__fixtures__/CreateDismissScenariosHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
    (callback: FrameRequestCallback): number => {
      callback(0);
      return 0;
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('createDismiss', () => {
  describe('default options', () => {
    test('registers outside press touch listeners as passive', async () => {
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

      try {
        render(CreateDismissBasicHost);

        await Promise.all(
          ['touchstart', 'touchmove', 'touchend'].map((eventName) =>
            waitFor(() => {
              expect(addEventListenerSpy).toHaveBeenCalledWith(eventName, expect.any(Function), {
                capture: true,
                passive: true,
              });
            }),
          ),
        );
      } finally {
        addEventListenerSpy.mockRestore();
      }
    });

    test('dismisses with escape key', async () => {
      render(CreateDismissBasicHost);
      await fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      await flushMicrotasks();
    });

    test('calls preventDefault on escape key dismiss', async () => {
      render(CreateDismissBasicHost);
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      flushSync(() => {
        document.body.dispatchEvent(event);
      });
      expect(event.defaultPrevented).toBe(true);
      await flushMicrotasks();
    });

    test('does not call preventDefault on escape key if close is canceled', async () => {
      render(CreateDismissBasicHost, { props: { mode: 'cancel' } });
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      flushSync(() => {
        document.body.dispatchEvent(event);
      });
      expect(event.defaultPrevented).toBe(false);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      await flushMicrotasks();
    });

    test('does not dismiss with escape key if IME is active', async () => {
      const onClose = vi.fn();
      vi.useFakeTimers();

      try {
        render(CreateDismissBasicHost, {
          props: { onClose, escapeKey: true },
        });

        const textbox = screen.getByRole('textbox');
        flushSync(() => {
          textbox.focus();
        });
        await flushMicrotasks();

        await fireEvent.input(textbox, { target: { value: 'あ' } });
        await fireEvent.compositionStart(textbox);
        await fireEvent.keyDown(textbox, { key: 'Escape', isComposing: true });
        await fireEvent.compositionEnd(textbox);

        // Advance past the compositionend timeout tick (0ms in jsdom)
        vi.advanceTimersByTime(0);

        expect(onClose).toHaveBeenCalledTimes(0);

        await fireEvent.keyDown(textbox, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });

    test('does not dismiss with escape key while a composition spans a reopen', async () => {
      render(CreateDismissBasicHost, { props: { mode: 'persistent' } });

      await fireEvent.compositionStart(document.body);
      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      await fireEvent.click(screen.getByRole('button', { name: 'open' }));
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.keyDown(document.body, { key: 'Escape', isComposing: true });
      await flushMicrotasks();
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    test('does not dismiss with the escape key that ends a composition spanning a reopen', async () => {
      render(CreateDismissBasicHost, { props: { mode: 'persistent' } });

      await fireEvent.compositionStart(document.body);
      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      await fireEvent.click(screen.getByRole('button', { name: 'open' }));

      // Safari fires `compositionend` before the `keydown` that ends the composition.
      await fireEvent.compositionEnd(document.body);
      await fireEvent.keyDown(document.body, { key: 'Escape' });
      await flushMicrotasks();
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    test('dismisses with escape key after closing during IME composition', async () => {
      render(CreateDismissBasicHost, { props: { mode: 'persistent' } });

      await fireEvent.compositionStart(screen.getByRole('textbox'));
      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      await fireEvent.compositionEnd(document.body);

      await fireEvent.click(screen.getByRole('button', { name: 'open' }));
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test.each([6, 12])(
      'does not dismiss a reopened popup when an old touch moves %s pixels and ends',
      async (distance) => {
        render(CreateDismissBasicHost, { props: { mode: 'reopen-toggle' } });

        const touch = { identifier: 1, target: document.body, clientX: 10, clientY: 10 };
        await fireEvent.touchStart(document.body, { touches: [touch], changedTouches: [touch] });

        await fireEvent.click(screen.getByRole('button'));
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        await fireEvent.click(screen.getByRole('button'));
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        const movedTouch = { ...touch, clientX: touch.clientX + distance };
        await fireEvent.touchMove(document.body, {
          touches: [movedTouch],
          changedTouches: [movedTouch],
        });
        await fireEvent.touchEnd(document.body, { touches: [], changedTouches: [movedTouch] });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        await fireEvent.touchStart(document.body, { touches: [touch], changedTouches: [touch] });
        await fireEvent.touchMove(document.body, {
          touches: [{ ...touch, clientX: 22 }],
          changedTouches: [{ ...touch, clientX: 22 }],
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      },
    );

    test('dismisses with outside pointer press', async () => {
      const user = userEvent.setup();
      render(CreateDismissBasicHost);
      await user.click(document.body);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('clears the inside marker when the interaction owner unmounts', async () => {
      const { rerender } = render(CreateDismissScenariosHost, {
        props: {
          scenario: 'owner-unmount',
          interactionMounted: true,
          outsidePress: false,
        },
      });

      await fireEvent.click(screen.getByRole('button'));
      await rerender({
        scenario: 'owner-unmount',
        interactionMounted: false,
        outsidePress: true,
      });
      await rerender({
        scenario: 'owner-unmount',
        interactionMounted: true,
        outsidePress: true,
      });
      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('dismisses with reference press', async () => {
      render(CreateDismissBasicHost, { props: { referencePress: true } });
      await fireEvent.pointerDown(screen.getByRole('button'));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('dismisses with native click', async () => {
      render(CreateDismissBasicHost, { props: { referencePress: true } });
      await fireEvent.click(screen.getByRole('button'));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('outsidePress function guard', async () => {
      const user = userEvent.setup();
      render(CreateDismissBasicHost, { props: { outsidePress: () => false } });
      await user.click(document.body);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    test('outsidePress ignored for third party elements', async () => {
      const user = userEvent.setup();
      render(CreateDismissBasicHost, { props: { mode: 'focus-manager' } });
      await flushMicrotasks();

      const thirdParty = document.createElement('div');
      thirdParty.setAttribute('data-testid', 'third-party');
      document.body.append(thirdParty);
      try {
        await user.click(thirdParty);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      } finally {
        thirdParty.remove();
      }
    });

    test('dismisses when clicking outside a shared shadow root', async () => {
      const user = userEvent.setup();
      const host = document.body.appendChild(document.createElement('div'));
      const shadowRoot = host.attachShadow({ mode: 'open' });
      const container = document.createElement('div');
      shadowRoot.appendChild(container);

      try {
        render(CreateDismissBasicHost, {
          props: { mode: 'shadow-portal', shadowRoot },
          target: container,
        });

        await user.click(document.body);
        expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
      } finally {
        host.remove();
      }
    });

    test('dismisses when clicking outside a shared shadow root while focus is managed', async () => {
      const user = userEvent.setup();
      const host = document.body.appendChild(document.createElement('div'));
      const shadowRoot = host.attachShadow({ mode: 'open' });
      const container = document.createElement('div');
      shadowRoot.appendChild(container);

      try {
        render(CreateDismissBasicHost, {
          props: { mode: 'shadow-portal-focus', shadowRoot },
          target: container,
        });
        await flushMicrotasks();

        await user.click(document.body);
        expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
      } finally {
        host.remove();
      }
    });

    test('outsidePress not ignored for nested floating elements', async () => {
      const user = userEvent.setup();
      const cases: Array<[boolean, boolean] | null> = [
        [true, true],
        [true, false],
        [false, true],
        null,
      ];

      for (const modal of cases) {
        const { unmount } = render(CreateDismissScenariosHost, {
          props: { scenario: 'nested-popovers', modal },
        });
        await flushMicrotasks();

        const popover1 = screen.getByTestId('popover-1');
        const popover2 = screen.getByTestId('popover-2');
        await user.click(popover2);
        expect(popover1).toBeInTheDocument();
        expect(popover2).toBeInTheDocument();
        await user.click(popover1);
        expect(popover2).not.toBeInTheDocument();

        unmount();
      }
    });
  });

  describe('options set to false', () => {
    test('does not dismiss with escape key', async () => {
      render(CreateDismissBasicHost, { props: { escapeKey: false } });
      await fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      await flushMicrotasks();
    });

    test('does not dismiss with outside press', async () => {
      const user = userEvent.setup();
      render(CreateDismissBasicHost, { props: { outsidePress: false } });
      await user.click(document.body);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    test('does not dismiss with reference pointer down', async () => {
      const user = userEvent.setup();
      render(CreateDismissBasicHost, { props: { referencePress: false } });
      await user.click(screen.getByRole('button'));
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    test('does not dismiss when clicking portaled children', async () => {
      render(CreateDismissBasicHost, { props: { mode: 'portaled-child' } });

      await fireEvent.pointerDown(screen.getByTestId('portaled-button'), {
        bubbles: true,
      });
      await flushMicrotasks();

      expect(screen.getByTestId('portaled-button')).toBeInTheDocument();
    });

    test('outsidePress function guard', async () => {
      const user = userEvent.setup();
      render(CreateDismissBasicHost, { props: { outsidePress: () => true } });
      await user.click(document.body);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  describe('prop: bubbles', () => {
    describe('normalizeProp', () => {
      test('undefined', () => {
        const { escapeKey, outsidePress } = normalizeProp();
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(true);
      });

      test('when false', () => {
        const { escapeKey, outsidePress } = normalizeProp(false);
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(false);
      });

      test('{}', () => {
        const { escapeKey, outsidePress } = normalizeProp({});
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(true);
      });

      test('{ escapeKey: false }', () => {
        const { escapeKey, outsidePress } = normalizeProp({ escapeKey: false });
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(true);
      });

      test('{ outsidePress: false }', () => {
        const { escapeKey, outsidePress } = normalizeProp({ outsidePress: false });
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(false);
      });
    });

    describe('prop: bubbles.outsidePress', () => {
      test('when true', async () => {
        render(CreateDismissScenariosHost, {
          props: { scenario: 'bubbles-outside' },
        });

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.getByTestId('inner')).toBeInTheDocument();

        await fireEvent.pointerDown(document.body);

        expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
      });

      test('when false', async () => {
        render(CreateDismissScenariosHost, {
          props: {
            scenario: 'bubbles-outside',
            outerBubbles: { outsidePress: false },
            innerBubbles: { outsidePress: false },
          },
        });

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.getByTestId('inner')).toBeInTheDocument();

        await fireEvent.pointerDown(document.body);

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();

        await fireEvent.pointerDown(document.body);

        expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
      });

      test('mixed', async () => {
        render(CreateDismissScenariosHost, {
          props: {
            scenario: 'bubbles-outside',
            outerBubbles: { outsidePress: true },
            innerBubbles: { outsidePress: false },
          },
        });

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.getByTestId('inner')).toBeInTheDocument();

        await fireEvent.pointerDown(document.body);

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();

        await fireEvent.pointerDown(document.body);

        expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
      });
    });

    describe('prop: bubbles.escapeKey', () => {
      test('without FloatingTree', async () => {
        const user = userEvent.setup();
        render(CreateDismissBasicHost, { props: { mode: 'without-tree' } });

        await flushMicrotasks();
        flushSync(() => {
          screen.getByTestId('focus-button').focus();
        });

        await waitFor(() => {
          expect(screen.getByRole('tooltip')).toBeInTheDocument();
        });

        await user.keyboard('{Escape}');

        await waitFor(() => {
          expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        });
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      test('when true', async () => {
        const user = userEvent.setup();
        render(CreateDismissScenariosHost, {
          props: {
            scenario: 'bubbles-escape',
            outerBubbles: true,
            innerBubbles: true,
          },
        });

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.getByTestId('inner')).toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
      });

      test('when false', async () => {
        const user = userEvent.setup();
        render(CreateDismissScenariosHost, {
          props: {
            scenario: 'bubbles-escape',
            outerBubbles: { escapeKey: false },
            innerBubbles: { escapeKey: false },
          },
        });

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.getByTestId('inner')).toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
      });

      test('mixed', async () => {
        const user = userEvent.setup();
        render(CreateDismissScenariosHost, {
          props: {
            scenario: 'bubbles-escape',
            outerBubbles: { escapeKey: true },
            innerBubbles: { escapeKey: false },
          },
        });

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.getByTestId('inner')).toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.getByTestId('outer')).toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.queryByTestId('outer')).not.toBeInTheDocument();
        expect(screen.queryByTestId('inner')).not.toBeInTheDocument();
      });
    });
  });

  describe('prop: capture', () => {
    describe('normalizeProp', () => {
      test('undefined', () => {
        const { escapeKey, outsidePress } = normalizeProp();
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(true);
      });

      test('{}', () => {
        const { escapeKey, outsidePress } = normalizeProp({});
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(true);
      });

      test('when true', () => {
        const { escapeKey, outsidePress } = normalizeProp(true);
        expect(escapeKey).toBe(true);
        expect(outsidePress).toBe(true);
      });

      test('when false', () => {
        const { escapeKey, outsidePress } = normalizeProp(false);
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(false);
      });

      test('{ escapeKey: true }', () => {
        const { escapeKey, outsidePress } = normalizeProp({ escapeKey: true });
        expect(escapeKey).toBe(true);
        expect(outsidePress).toBe(true);
      });

      test('{ outsidePress: false }', () => {
        const { escapeKey, outsidePress } = normalizeProp({ outsidePress: false });
        expect(escapeKey).toBe(false);
        expect(outsidePress).toBe(false);
      });
    });

    describe('prop: capture.outsidePress', () => {
      test('when true', async () => {
        const user = userEvent.setup();
        render(CreateDismissScenariosHost, {
          props: { scenario: 'capture-overlay' },
        });

        expect(screen.getByText('outer')).toBeInTheDocument();
        expect(screen.getByText('inner')).toBeInTheDocument();

        await user.click(screen.getByText('outer'));

        expect(screen.getByText('outer')).toBeInTheDocument();
        expect(screen.queryByText('inner')).not.toBeInTheDocument();

        await user.click(screen.getByText('outside'));

        expect(screen.queryByText('outer')).not.toBeInTheDocument();
        expect(screen.queryByText('inner')).not.toBeInTheDocument();
      });
    });

    describe('prop: capture.escapeKey', () => {
      test('when false', async () => {
        const user = userEvent.setup();
        render(CreateDismissScenariosHost, {
          props: { scenario: 'capture-overlay' },
        });

        expect(screen.getByText('outer')).toBeInTheDocument();
        expect(screen.getByText('inner')).toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.getByText('outer')).toBeInTheDocument();
        expect(screen.queryByText('inner')).not.toBeInTheDocument();

        await user.keyboard('{Escape}');

        expect(screen.queryByText('outer')).not.toBeInTheDocument();
        expect(screen.queryByText('inner')).not.toBeInTheDocument();
      });
    });
  });

  describe('outsidePressEvent: intentional', () => {
    test('dragging outside the floating element does not close', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });
      const floatingEl = screen.getByRole('tooltip');
      await fireEvent.mouseDown(floatingEl);
      await fireEvent.mouseUp(document.body);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      await flushMicrotasks();
    });

    test('dragging inside the floating element does not close', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });
      const floatingEl = screen.getByRole('tooltip');
      await fireEvent.mouseDown(document.body);
      await fireEvent.mouseUp(floatingEl);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      await flushMicrotasks();
    });

    test('dragging outside the floating element then clicking outside closes', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });
      const floatingEl = screen.getByRole('tooltip');
      await fireEvent.mouseDown(floatingEl);
      await fireEvent.mouseUp(document.body);
      await fireEvent.click(document.body);
      await fireEvent.click(document.body);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('dragging outside the floating element then clicking outside closes with mouse clicks', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });
      const floatingEl = screen.getByRole('tooltip');
      await fireEvent.pointerDown(floatingEl, { pointerType: 'mouse' });
      await fireEvent.mouseDown(floatingEl);
      await fireEvent.mouseUp(document.body);

      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('mouse click whose press started before open does not close', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });

      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('compatibility events whose pointerdown opened the floating element do not count as a new press', async () => {
      render(CreateDismissBasicHost, {
        props: { mode: 'open-on-pointerdown', outsidePressEvent: 'intentional' },
      });

      const openButton = screen.getByRole('button', { name: 'Open' });
      await fireEvent.pointerDown(openButton, { pointerType: 'mouse' });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.mouseDown(openButton);
      await fireEvent.mouseUp(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('keyboard-generated outside click without a prior press closes', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });

      await fireEvent.click(document.body, { detail: 0 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('press-less outside click reporting a pointer type closes', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });

      const click = new MouseEvent('click', { bubbles: true, detail: 0 });
      Object.defineProperty(click, 'pointerType', { value: 'mouse' });
      await fireEvent(document.body, click);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('press seen in a previous open session does not leak into a reopen', async () => {
      render(CreateDismissBasicHost, {
        props: { mode: 'reopen-toggle', outsidePressEvent: 'intentional' },
      });

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      await fireEvent.click(screen.getByRole('button'));
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('press seen before a same-batch close and reopen does not leak into the new session', async () => {
      let rootStore!: FloatingRootStore;
      render(CreateDismissBasicHost, {
        props: {
          outsidePressEvent: 'intentional',
          onStoreReady: (store: FloatingRootStore) => {
            rootStore = store;
          },
        },
      });

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);

      flushSync(() => {
        rootStore.setOpen(false, createChangeEventDetails(REASONS.none));
        rootStore.setOpen(true, createChangeEventDetails(REASONS.none));
      });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('press survives a redundant open dispatch while already open', async () => {
      let rootStore!: FloatingRootStore;
      render(CreateDismissBasicHost, {
        props: {
          outsidePressEvent: 'intentional',
          onStoreReady: (store: FloatingRootStore) => {
            rootStore = store;
          },
        },
      });

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);

      flushSync(() => {
        rootStore.setOpen(true, createChangeEventDetails(REASONS.none));
      });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('press survives listener re-attachment while open', async () => {
      const { rerender } = render(CreateDismissBasicHost, {
        props: { outsidePressEvent: 'intentional' },
      });

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.mouseDown(document.body);

      await rerender({ outsidePressEvent: 'intentional', escapeKey: false });

      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('pointerdown-only press while open allows the outside click to close', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });

      await fireEvent.pointerDown(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('non-primary-button press does not count as an outside press', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse', button: 2 });
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('cancelled press does not count as an outside press', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });

      await fireEvent.pointerDown(document.body, { pointerType: 'touch' });
      await fireEvent.pointerCancel(document.body);
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await fireEvent.click(document.body, { detail: 1 });
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('inside click then programmatic outside click closes', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });
      const insideInput = screen.getByRole('textbox');

      await fireEvent.mouseDown(insideInput);
      await fireEvent.mouseUp(insideInput);
      await fireEvent.click(insideInput);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.click(document.body);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('inside click after drag does not cause immediate close on first outside click', async () => {
      render(CreateDismissBasicHost, { props: { outsidePressEvent: 'intentional' } });
      const floatingEl = screen.getByRole('tooltip');
      const insideInput = screen.getByRole('textbox');

      await fireEvent.mouseDown(floatingEl);
      await fireEvent.mouseUp(document.body);

      await fireEvent.click(insideInput);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.click(document.body);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();

      await fireEvent.click(document.body);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    test('drag ending on outsidePress-ignored target does not consume next outside click', async () => {
      render(CreateDismissBasicHost, {
        props: {
          outsidePressEvent: 'intentional',
          outsidePress: (event: MouseEvent | TouchEvent) =>
            !(event.target as Element)?.closest('[data-testid="ignore"]'),
        },
      });
      const floatingEl = screen.getByRole('tooltip');
      const ignored = document.createElement('div');
      ignored.setAttribute('data-testid', 'ignore');
      document.body.append(ignored);

      try {
        await fireEvent.mouseDown(floatingEl);
        await fireEvent.mouseUp(ignored);

        await fireEvent.click(document.body);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        ignored.remove();
      }
    });

    test('press start prevented inside does not require double outside click', async () => {
      vi.useFakeTimers();
      try {
        render(CreateDismissBasicHost, {
          props: { mode: 'scrubber', outsidePressEvent: 'intentional' },
        });
        const scrubber = screen.getByTestId('scrubber');

        await fireEvent.pointerDown(scrubber, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseDown(scrubber, { button: 0 });
        await fireEvent.pointerUp(document.body, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseUp(document.body, { button: 0 });

        vi.advanceTimersByTime(0);

        await fireEvent.pointerDown(document.body, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseDown(document.body, { button: 0 });
        await fireEvent.pointerUp(document.body, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseUp(document.body, { button: 0 });
        await fireEvent.click(document.body);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    test('press start prevented inside suppresses only immediate outside click', async () => {
      vi.useFakeTimers();
      try {
        render(CreateDismissBasicHost, {
          props: { mode: 'scrubber', outsidePressEvent: 'intentional' },
        });
        const scrubber = screen.getByTestId('scrubber');

        await fireEvent.pointerDown(scrubber, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseDown(scrubber, { button: 0 });
        await fireEvent.pointerUp(document.body, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseUp(document.body, { button: 0 });

        await fireEvent.click(document.body);
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        vi.advanceTimersByTime(0);

        await fireEvent.click(document.body);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    test('pointercancel after prevented press start suppresses immediate outside click', async () => {
      vi.useFakeTimers();
      try {
        render(CreateDismissBasicHost, {
          props: { mode: 'scrubber', outsidePressEvent: 'intentional' },
        });
        const scrubber = screen.getByTestId('scrubber');

        await fireEvent.pointerDown(scrubber, { pointerType: 'mouse', button: 0 });
        await fireEvent.mouseDown(scrubber, { button: 0 });
        await fireEvent.pointerCancel(document.body, { pointerType: 'mouse' });

        await fireEvent.click(document.body);
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        vi.advanceTimersByTime(0);

        await fireEvent.click(document.body);
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  test('nested floating elements with different portal containers', async () => {
    const user = userEvent.setup();
    render(CreateDismissScenariosHost, { props: { scenario: 'diff-portals' } });

    await user.click(screen.getByText('open 1'));
    expect(screen.getByText('open 2')).toBeInTheDocument();

    await user.click(screen.getByText('open 2'));
    await flushMicrotasks();

    expect(screen.getByText('open 1')).toBeInTheDocument();
    expect(screen.getByText('open 2')).toBeInTheDocument();
    expect(screen.getByText('nested')).toBeInTheDocument();
  });
});
