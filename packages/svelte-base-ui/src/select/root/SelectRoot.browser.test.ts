import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import userEvent from '@testing-library/user-event';
import { userEvent as browserUserEvent } from 'vitest/browser';
import SelectRootBrowserHost from '../__fixtures__/SelectRootBrowserHost.svelte';

function pressWithTouch(element: HTMLElement): void {
  fireEvent.pointerDown(element, { pointerType: 'touch' });
  fireEvent.mouseDown(element);
}

function isScrollLocked(doc: Document): boolean {
  const html = doc.documentElement;
  const body = doc.body;
  return (
    html.style.overflow === 'hidden' ||
    body.style.overflow === 'hidden' ||
    html.style.overflowY === 'hidden' ||
    body.style.overflowY === 'hidden' ||
    body.style.position === 'fixed' ||
    doc.querySelector('[data-base-ui-scroll-lock]') !== null
  );
}

function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(async () => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  cleanup();
  await waitFor(() => {
    expect(isScrollLocked(document)).toBe(false);
  });
});

describe('<Select.Root /> browser', () => {
  describe('scroll locking', () => {
    describe('interaction type tracking (openMethod)', () => {
      it('keeps touch interaction type when reopening quickly after close', async ({
        onTestFinished,
      }) => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        let nextFrameId = 0;
        const frameCallbacks = new Map<number, FrameRequestCallback>();

        const requestAnimationFrameSpy = vi
          .spyOn(window, 'requestAnimationFrame')
          .mockImplementation((callback: FrameRequestCallback) => {
            nextFrameId += 1;
            frameCallbacks.set(nextFrameId, callback);
            return nextFrameId;
          });
        const cancelAnimationFrameSpy = vi
          .spyOn(window, 'cancelAnimationFrame')
          .mockImplementation((id: number) => {
            frameCallbacks.delete(id);
          });

        onTestFinished(() => {
          requestAnimationFrameSpy.mockRestore();
          cancelAnimationFrameSpy.mockRestore();
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
        });

        render(SelectRootBrowserHost, { mode: 'touch-reopen-quick' });
        const trigger = screen.getByRole('combobox');

        function flushAnimationFrames() {
          let iterations = 0;
          while (frameCallbacks.size > 0) {
            if (iterations > 20) {
              throw new Error('Exceeded maximum animation frame flush iterations.');
            }
            const pending = Array.from(frameCallbacks.values());
            frameCallbacks.clear();
            pending.forEach((callback) => callback(0));
            iterations += 1;
          }
        }

        pressWithTouch(trigger);
        flushSync(() => flushAnimationFrames());

        await waitFor(() => {
          expect(screen.queryByRole('listbox')).not.toBe(null);
        });

        pressWithTouch(trigger);
        flushSync(() => flushAnimationFrames());

        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });

        // Re-open while the previous close animation is still pending.
        pressWithTouch(trigger);
        flushSync(() => flushAnimationFrames());

        await waitFor(() => {
          expect(screen.queryByRole('listbox')).not.toBe(null);
        });

        await waitMs(30);
        expect(isScrollLocked(trigger.ownerDocument)).toBe(false);
      });

      it('keeps touch positioning during the close transition', async ({ onTestFinished }) => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        onTestFinished(() => {
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
        });

        render(SelectRootBrowserHost, { mode: 'touch-close-transition' });
        const trigger = screen.getByRole('combobox');

        pressWithTouch(trigger);
        const popup = await screen.findByRole('listbox');
        const positioner = popup.parentElement as HTMLElement;

        await waitFor(() => {
          expect(getComputedStyle(positioner).position).toBe('absolute');
        });

        pressWithTouch(trigger);

        await waitFor(() => {
          expect(popup).toHaveAttribute('data-ending-style');
        });
        expect(getComputedStyle(positioner).position).toBe('absolute');
      });

      it('keeps the selected item highlighted when reopening after a touch-driven mouseleave', async () => {
        render(SelectRootBrowserHost, { mode: 'touch-mouseleave-highlight' });

        const trigger = screen.getByRole('combobox');
        pressWithTouch(trigger);

        await waitFor(() => {
          expect(screen.getByRole('listbox')).toBeInTheDocument();
        });

        const optionB = screen.getByRole('option', { name: 'b' });
        fireEvent.pointerDown(optionB, { pointerType: 'touch' });
        fireEvent.click(optionB);
        fireEvent.mouseLeave(optionB, { clientX: -1, clientY: -1 });

        pressWithTouch(trigger);

        await waitFor(() => {
          expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-highlighted');
        });
      });

      it('recomputes positioning before the popup becomes visible again after touch dismiss', async ({
        onTestFinished,
      }) => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        onTestFinished(() => {
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
        });

        const onOpenChangeComplete = vi.fn();
        const user = userEvent.setup();
        render(SelectRootBrowserHost, {
          mode: 'touch-dismiss-recompute',
          onOpenChangeComplete,
        });

        const trigger = screen.getByRole('combobox');
        const outside = screen.getByTestId('outside');

        await waitFor(() => {
          const gap =
            document.documentElement.clientHeight - trigger.getBoundingClientRect().bottom;
          expect(Math.abs(gap - 100)).toBeLessThanOrEqual(1);
        });

        pressWithTouch(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('listbox')).not.toBe(null);
        });

        const initialPositioner = screen.getByTestId('positioner');
        await waitFor(() => {
          expect(initialPositioner).toHaveAttribute('data-side', 'top');
        });

        pressWithTouch(outside);

        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });
        await waitFor(() => {
          expect(onOpenChangeComplete.mock.calls.some(([value]) => value === false)).toBe(true);
        });
        await waitFor(() => {
          expect(screen.getByTestId('positioner').style.opacity).toBe('0');
        });

        pressWithTouch(trigger);

        await waitFor(() => {
          expect(screen.getByTestId('positioner').style.opacity).not.toBe('0');
        });

        const reopenedPositioner = screen.getByTestId('positioner');
        const reopenedList = screen.getByRole('listbox');
        expect(reopenedPositioner).toHaveAttribute('data-side', 'top');
        expect(reopenedList.getBoundingClientRect().height).toBeGreaterThan(200);

        await user.click(outside);
      });
    });

    describe('touch scroll lock', () => {
      it('applies scroll lock when a touch-opened popup covers the viewport width', async () => {
        render(SelectRootBrowserHost, { mode: 'touch-scroll-lock-wide' });

        const trigger = screen.getByTestId('trigger');
        pressWithTouch(trigger);
        await screen.findByRole('listbox');

        await waitFor(() => {
          expect(isScrollLocked(trigger.ownerDocument)).toBe(true);
        });
      });

      it('does not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
        render(SelectRootBrowserHost, { mode: 'touch-scroll-lock-narrow' });

        const trigger = screen.getByTestId('trigger');
        pressWithTouch(trigger);
        await screen.findByRole('listbox');

        await waitSingleFrame();
        expect(isScrollLocked(trigger.ownerDocument)).toBe(false);
      });
    });
  });

  describe('scroll arrows', () => {
    it('keeps a scroll arrow mounted while its exit animation runs', async ({ onTestFinished }) => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      onTestFinished(() => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
      });

      let scrollTop = 0;

      render(SelectRootBrowserHost, {
        mode: 'scroll-arrow-exit',
        onListNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'scrollTop', {
            configurable: true,
            get: () => scrollTop,
            set: (value: number) => {
              scrollTop = value;
            },
          });
          Object.defineProperty(node, 'scrollHeight', { value: 100, configurable: true });
          Object.defineProperty(node, 'clientHeight', { value: 60, configurable: true });
        },
      });

      const list = screen.getByRole('listbox');

      await waitFor(() => {
        expect(screen.getByTestId('scroll-arrow')).toHaveAttribute('data-visible');
      });

      scrollTop = 40;
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(screen.getByTestId('scroll-arrow')).toHaveAttribute('data-ending-style');
      });

      await waitFor(() => {
        expect(screen.queryByTestId('scroll-arrow')).toBe(null);
      });
    });
  });

  describe('select inside popover', () => {
    async function fireHeldPress(target: Element) {
      fireEvent.pointerDown(target, { button: 0, buttons: 1, pointerType: 'mouse' });
      fireEvent.mouseDown(target, { button: 0, buttons: 1 });
      await waitMs(50);
      fireEvent.pointerUp(target, { button: 0, buttons: 0, pointerType: 'mouse' });
      fireEvent.mouseUp(target, { button: 0, buttons: 0 });
      fireEvent.click(target, { button: 0 });
    }

    it('dismisses the popover with one outside press after reopening an aligned select', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'popover-reopen-aligned' });

      await user.pointer({ keys: '[MouseLeft>]', target: screen.getByTestId('select-trigger') });
      await user.pointer({
        keys: '[/MouseLeft]',
        target: await screen.findByRole('option', { name: 'Gala' }),
      });
      await user.click(await screen.findByRole('option', { name: 'Fuji' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(screen.queryByTestId('popover-popup')).not.toBe(null);

      await fireHeldPress(document.body);

      await waitFor(() => {
        expect(screen.queryByTestId('popover-popup')).toBe(null);
      });
    });

    it('dismisses the popover after reopening a selected aligned select', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'popover-reopen-selected' });

      await user.click(screen.getByRole('button', { name: 'Open popover' }));
      await screen.findByTestId('popover-popup');

      await user.click(screen.getByTestId('select-trigger'));
      await user.click(await screen.findByRole('option', { name: 'Gala' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.pointer({ keys: '[MouseLeft>]', target: screen.getByTestId('select-trigger') });
      const selectedOption = await screen.findByRole('option', { name: 'Gala' });
      await user.pointer({ keys: '[/MouseLeft]', target: selectedOption });

      await user.click(await screen.findByRole('option', { name: 'Fuji' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await fireHeldPress(document.body);

      await waitFor(() => {
        expect(screen.queryByTestId('popover-popup')).toBe(null);
      });
    });

    it('keeps a modal popover open when choosing a non-modal aligned select item', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'popover-modal-nonmodal-select' });

      await user.click(screen.getByTestId('select-trigger'));
      await screen.findByRole('listbox');

      await user.click(screen.getByRole('option', { name: 'Two' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(screen.queryByTestId('popover-popup')).not.toBe(null);
    });

    it('does not bubble Escape from a non-modal select to the popover', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'popover-escape-bubble' });

      await user.click(screen.getByTestId('select-trigger'));
      await screen.findByRole('listbox');

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(screen.queryByTestId('popover-popup')).not.toBe(null);
    });

    it('returns focus to the opener when a select is opened programmatically inside a popover', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'popover-programmatic-open' });

      const selectOpener = screen.getByRole('button', {
        name: 'Open select programmatically',
      });
      await user.click(selectOpener);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      await user.click(screen.getByRole('option', { name: 'Two' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      await waitFor(() => {
        expect(selectOpener).toHaveFocus();
      });
      expect(screen.queryByTestId('popover-popup')).not.toBe(null);
    });

    it('does not consume the next outside press after a native drag from a modal select trigger outside all popups', async () => {
      render(SelectRootBrowserHost, { mode: 'popover-drag-outside' });

      const selectTrigger = screen.getByTestId('select-trigger');
      const rect = selectTrigger.getBoundingClientRect();
      const startX = rect.left + rect.width / 2;
      const startY = rect.top + rect.height / 2;

      fireEvent.pointerDown(selectTrigger, {
        button: 0,
        buttons: 1,
        clientX: startX,
        clientY: startY,
        pointerType: 'mouse',
      });
      fireEvent.mouseDown(selectTrigger, {
        button: 0,
        buttons: 1,
        clientX: startX,
        clientY: startY,
      });

      await screen.findByRole('listbox');

      const endX = 400;
      const endY = 20;
      const endTarget = (document.elementFromPoint(endX, endY) ?? document.body) as Element;

      fireEvent.pointerMove(endTarget, {
        button: 0,
        buttons: 1,
        clientX: endX,
        clientY: endY,
        pointerType: 'mouse',
      });
      fireEvent.mouseMove(endTarget, { button: 0, buttons: 1, clientX: endX, clientY: endY });
      fireEvent.pointerUp(endTarget, {
        button: 0,
        buttons: 0,
        clientX: endX,
        clientY: endY,
        pointerType: 'mouse',
      });
      fireEvent.mouseUp(endTarget, { button: 0, buttons: 0, clientX: endX, clientY: endY });

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(screen.queryByTestId('popover-popup')).not.toBe(null);

      fireEvent.pointerDown(document.body, {
        button: 0,
        buttons: 1,
        clientX: endX,
        clientY: endY,
        pointerType: 'mouse',
      });
      fireEvent.mouseDown(document.body, { button: 0, buttons: 1, clientX: endX, clientY: endY });
      fireEvent.pointerUp(document.body, {
        button: 0,
        buttons: 0,
        clientX: endX,
        clientY: endY,
        pointerType: 'mouse',
      });
      fireEvent.mouseUp(document.body, { button: 0, buttons: 0, clientX: endX, clientY: endY });
      fireEvent.click(document.body, { button: 0, clientX: endX, clientY: endY });

      await waitFor(() => {
        expect(screen.queryByTestId('popover-popup')).toBe(null);
      });
    });
  });

  describe('prop: readOnly', () => {
    it('moves the highlight with typeahead while the popup is open', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootBrowserHost, {
        mode: 'readonly-open-typeahead',
        onValueChange: handleValueChange,
      });

      const apple = await screen.findByRole('option', { name: 'apple' });
      const banana = screen.getByRole('option', { name: 'banana' });

      flushSync(() => apple.focus());
      await user.keyboard('b');

      await waitFor(() => {
        expect(banana).toHaveAttribute('data-highlighted');
      });
      expect(handleValueChange.mock.calls.length).toBe(0);
      expect(screen.getByTestId('value').textContent).toBe('');
    });
  });

  describe('Form', () => {
    it('submits to an external form when `form` is provided', () => {
      const submitSpy = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        return formData.get('country');
      });

      render(SelectRootBrowserHost, { mode: 'form-external-single', onSubmit: submitSpy });

      fireEvent.click(screen.getByText('Submit'));

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value).toBe('US');
    });

    it('submits multiple values to an external form when `form` is provided', () => {
      const submitSpy = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        return formData.getAll('countries');
      });

      render(SelectRootBrowserHost, { mode: 'form-external-multiple', onSubmit: submitSpy });

      fireEvent.click(screen.getByText('Submit'));

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value).toEqual(['US', 'CA']);
    });
  });

  describe('dynamic items', () => {
    it('resets aligned positioning after controlled value reset and option replacement', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'dyn-aligned-reset' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await user.click(await screen.findByRole('option', { name: 'a-35' }));
      await user.click(screen.getByTestId('replace-options'));
      await user.click(trigger);

      const listbox = await screen.findByRole('listbox');
      const positioner = screen.getByTestId('positioner');
      const firstOption = screen.getByRole('option', { name: 'b-0' });

      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
      await waitFor(() => expect(listbox.scrollTop).toBe(0));
      await waitFor(() =>
        expect(firstOption.getBoundingClientRect().top).toBeGreaterThanOrEqual(
          positioner.getBoundingClientRect().top,
        ),
      );
    });

    it('resets aligned positioning when value reset, option replacement, and controlled open happen together', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'dyn-aligned-reset-together' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await user.click(await screen.findByRole('option', { name: 'a-35' }));
      await user.click(screen.getByTestId('replace-options-and-open'));

      const listbox = await screen.findByRole('listbox');
      const positioner = screen.getByTestId('positioner');
      const firstOption = screen.getByRole('option', { name: 'b-0' });

      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
      await waitFor(() => expect(listbox.scrollTop).toBe(0));
      await waitFor(() =>
        expect(firstOption.getBoundingClientRect().top).toBeGreaterThanOrEqual(
          positioner.getBoundingClientRect().top,
        ),
      );
    });

    it('resets aligned positioning when a stale controlled value, option replacement, and controlled open happen together', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'dyn-aligned-stale-value' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await user.click(await screen.findByRole('option', { name: 'a-35' }));
      await user.click(screen.getByTestId('replace-options-and-open'));

      const listbox = await screen.findByRole('listbox');
      const positioner = screen.getByTestId('positioner');
      const firstOption = screen.getByRole('option', { name: 'b-0' });

      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
      await waitFor(() => expect(listbox.scrollTop).toBe(0));
      await waitFor(() =>
        expect(firstOption.getBoundingClientRect().top).toBeGreaterThanOrEqual(
          positioner.getBoundingClientRect().top,
        ),
      );
    });
  });

  describe('typeahead', () => {
    it('does not trigger selection when Space is pressed during text navigation', async () => {
      const handleItemClick = vi.fn();
      const handleValueChange = vi.fn();
      const user = userEvent.setup();

      render(SelectRootBrowserHost, {
        mode: 'ta-space-open',
        onValueChange: handleValueChange,
        onItemClick: handleItemClick,
      });

      const options = screen.getAllByRole('option');
      flushSync(() => options[0]!.focus());

      await user.keyboard('Item T');

      expect(handleItemClick.mock.calls.length > 0).toBe(false);
      expect(handleValueChange.mock.calls.length > 0).toBe(false);

      await waitFor(() => {
        expect(options[1]).toHaveFocus();
      });
    });

    it('skips disabled items when highlighting via typeahead on an open popup', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'ta-skip-disabled-open' });

      const apricot = await screen.findByRole('option', { name: 'apricot' });
      const avocado = screen.getByRole('option', { name: 'avocado' });

      flushSync(() => avocado.focus());
      await user.keyboard('a');

      await waitFor(() => {
        expect(avocado).toHaveAttribute('data-highlighted');
      });
      expect(apricot).not.toHaveAttribute('data-highlighted');
    });
  });

  describe('prop: multiple', () => {
    it('aligns the first selected item with the trigger when alignItemWithTrigger is active', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'multi-aligned-first-selected' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const anchorItem = await screen.findByRole('option', { name: 'opt-10' });
      await waitFor(() => {
        expect(anchorItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-side', 'none');
      });

      const verticalCenter = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return rect.top + rect.height / 2;
      };

      await waitFor(() => {
        expect(
          Math.abs(verticalCenter(anchorItem) - verticalCenter(trigger)),
        ).toBeLessThanOrEqual(1);
      });
    });

    it('scrolls the first selected item into view on open', async ({ onTestFinished }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'multi-scroll-into-view' });

      scrollIntoView.mockClear();
      await user.click(screen.getByTestId('trigger'));

      const selectedItem = await screen.findByRole('option', { name: 'item 80' });
      await waitFor(() => {
        expect(selectedItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(scrollIntoView.mock.contexts).toContain(selectedItem);
      });
    });

    it('does not submit multiple values when disabled', async () => {
      const submitSpy = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        return formData.getAll('select');
      });

      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'multi-disabled-submit', onSubmit: submitSpy });

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value).toEqual([]);
    });
  });

  describe('prop: highlightItemOnHover', () => {
    it('highlights the first item after opening when alignItemWithTrigger is active and no value is selected', async () => {
      render(SelectRootBrowserHost, { mode: 'hover-aligned-first' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
      fireEvent.mouseDown(trigger);

      const optionA = await screen.findByRole('option', { name: 'a' });

      await waitFor(() => {
        expect(optionA).toHaveAttribute('data-highlighted');
      });
    });
  });

  describe('item-aligned popup interaction', () => {
    async function settleFrames() {
      await waitSingleFrame();
      await waitSingleFrame();
    }

    function getPopupGeometry() {
      const popup = screen.getByTestId('popup');
      const rect = popup.getBoundingClientRect();
      return { top: rect.top, height: rect.height, scrollTop: popup.scrollTop };
    }

    it('does not move the popup or its list when hovering items at its edges', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'aligned-hover-edges' });

      // Establish a prior real pointer coordinate so WebKit's first hover emits non-zero movement.
      await browserUserEvent.hover(screen.getByTestId('trigger'));
      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Item 15' })).toHaveFocus();
      });
      await settleFrames();
      const before = getPopupGeometry();
      const popupRect = screen.getByTestId('popup').getBoundingClientRect();
      const options = screen.getAllByRole('option');
      const topEdgeItem = options.find((option) => {
        return option.getBoundingClientRect().bottom > popupRect.top;
      })!;
      const bottomEdgeItem = options
        .filter((option) => {
          return option.getBoundingClientRect().top < popupRect.bottom;
        })
        .at(-1)!;

      for (const item of [bottomEdgeItem, topEdgeItem]) {
        const itemRect = item.getBoundingClientRect();
        const visibleTop = Math.max(itemRect.top, popupRect.top) - itemRect.top;
        const visibleBottom = Math.min(itemRect.bottom, popupRect.bottom) - itemRect.top;
        const visibleY = Math.round((visibleTop + visibleBottom) / 2);
        await browserUserEvent.hover(item, { position: { x: 4, y: visibleY }, force: true });
        await waitFor(() => {
          expect(item).toHaveAttribute('data-highlighted');
        });
        await settleFrames();
        expect(getPopupGeometry()).toEqual(before);
      }
    });

    it('keeps the highlighted item visible while keyboard navigation grows the popup', async () => {
      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'aligned-keyboard-grow' });

      flushSync(() => screen.getByTestId('trigger').focus());
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Item 1' })).toHaveFocus();
      });
      await settleFrames();
      const positioner = screen.getByTestId('positioner');
      const initialHeight = positioner.getBoundingClientRect().height;

      function isInsidePopup(name: string) {
        const popupRect = screen.getByTestId('popup').getBoundingClientRect();
        const itemRect = screen.getByRole('option', { name }).getBoundingClientRect();
        return itemRect.top >= popupRect.top - 1 && itemRect.bottom <= popupRect.bottom + 1;
      }

      async function navigate(from: number, to: number) {
        await user.keyboard('{ArrowDown}'.repeat(to - from));
        await waitFor(() => {
          expect(screen.getByRole('option', { name: `Item ${to}` })).toHaveFocus();
        });
        await settleFrames();
      }

      await navigate(1, 9);
      expect(positioner.getBoundingClientRect().height).toBeGreaterThan(initialHeight);
      expect(isInsidePopup('Item 0')).toBe(true);
      expect(isInsidePopup('Item 9')).toBe(true);

      await navigate(9, 25);
      expect(positioner.getBoundingClientRect().height).toBeGreaterThan(initialHeight + 100);
      expect(isInsidePopup('Item 25')).toBe(true);
    });
  });

  describe('closing', () => {
    it('keeps the highlight on the item while the popup animates out', async ({
      onTestFinished,
    }) => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      onTestFinished(() => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
      });

      const user = userEvent.setup();
      render(SelectRootBrowserHost, { mode: 'closing-highlight-anim' });

      flushSync(() => screen.getByTestId('trigger').focus());
      await user.keyboard('{ArrowDown}');
      const optionA = await screen.findByRole('option', { name: 'a' });
      const optionB = screen.getByRole('option', { name: 'b' });
      await waitFor(() => {
        expect(optionA).toHaveFocus();
      });
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(optionB).toHaveFocus();
      });

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
      });
      expect(optionB).toHaveAttribute('data-highlighted');

      fireEvent.mouseMove(optionA, { movementX: 1, movementY: 1 });
      expect(optionB).toHaveAttribute('data-highlighted');
    });
  });
});
