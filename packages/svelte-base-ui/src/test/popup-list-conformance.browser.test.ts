import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import PopupListConformanceHost from './__fixtures__/PopupListConformanceHost.svelte';
import type { PopupListKind } from './popupListConformanceTests.js';

const ITEMS = Array.from({ length: 12 }, (_, i) => `Item ${i}`);
const ITEM_HEIGHT = 30;

interface BrowserListConfig {
  kind: PopupListKind;
  itemRole: 'menuitem' | 'option';
  selectable?: boolean;
  typeahead?: boolean;
  homeEnd?: boolean;
  listEnd: 'wrap' | 'stop' | 'escape';
  modal: boolean;
}

async function waitFrames(count = 2): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }
}

async function resetBrowserPointer(): Promise<void> {
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore if body is empty
  }
}

function isFullyVisible(item: Element, scroller: Element): boolean {
  const itemRect = item.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  return itemRect.top >= scrollerRect.top - 1 && itemRect.bottom <= scrollerRect.bottom + 1;
}

function describePopupListBrowser(config: BrowserListConfig) {
  const {
    kind,
    itemRole,
    selectable = false,
    typeahead = true,
    homeEnd = true,
    listEnd,
    modal,
  } = config;

  function getTrigger(): HTMLElement {
    return document.querySelector<HTMLElement>('[data-testid="trigger"]')!;
  }

  function getScroller(): HTMLElement {
    return document.querySelector<HTMLElement>('[data-scroller]')!;
  }

  function getItems(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>(`[role="${itemRole}"]`));
  }

  function getItem(index: number): HTMLElement {
    return getItems().find((el) => el.textContent?.trim() === ITEMS[index])!;
  }

  function getHighlightedIndex(): number {
    const highlighted = getItems().filter((el) => el.hasAttribute('data-highlighted'));
    if (highlighted.length > 1) {
      throw new Error(`Popup list conformance: ${highlighted.length} items are highlighted.`);
    }
    return highlighted.length ? ITEMS.indexOf(highlighted[0]!.textContent?.trim() ?? '') : -1;
  }

  async function waitForOpen(): Promise<void> {
    await expect.poll(() => getTrigger().getAttribute('aria-expanded')).toBe('true');
    await expect.poll(() => getItems().length).toBeGreaterThan(0);
    await waitFrames(2);
  }

  async function waitForClosed(): Promise<void> {
    await expect.poll(() => getTrigger().getAttribute('aria-expanded')).toBe('false');
  }

  async function openWithMouse(): Promise<void> {
    await userEvent.click(getTrigger());
    await waitForOpen();
  }

  async function openWithKeyboard(): Promise<number> {
    getTrigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitForOpen();
    await expect.poll(() => getHighlightedIndex()).toBeGreaterThanOrEqual(0);
    return getHighlightedIndex();
  }

  async function navigateTo(from: number, to: number): Promise<void> {
    const key = to > from ? '{ArrowDown}' : '{ArrowUp}';
    const steps = Math.abs(to - from);
    for (let i = 0; i < steps; i += 1) {
      await userEvent.keyboard(key);
    }
    await expect.poll(() => getHighlightedIndex()).toBe(to);
  }

  describe(`Popup list browser conformance (${kind})`, () => {
    it('keeps the keyboard highlight while the list scrolls under a resting pointer', async ({
      onTestFinished,
    }) => {
      onTestFinished(resetBrowserPointer);
      await render(PopupListConformanceHost, { kind });
      await openWithMouse();

      await userEvent.hover(getItem(1));
      await expect.poll(() => getHighlightedIndex()).toBe(1);

      await navigateTo(1, 9);
      await waitFrames(3);

      expect(getHighlightedIndex()).toBe(9);
    });

    it('does not scroll the list when hovering a partially visible item at either edge', async () => {
      await render(PopupListConformanceHost, { kind });
      await openWithMouse();

      const scroller = getScroller();
      expect(scroller.scrollTop).toBe(0);

      // Item 3 spans 90-120px in a 100px viewport, so only its top 10px are visible.
      // Use real browser hover with `force: true` so Playwright does not auto-scroll the
      // partially clipped item while still emitting real non-zero movement deltas in WebKit.
      await userEvent.hover(getItem(3), { position: { x: 10, y: 4 }, force: true });
      await expect.poll(() => getHighlightedIndex()).toBe(3);
      await waitFrames(2);
      expect(scroller.scrollTop).toBe(0);

      // Item 1 spans 30-60px, so at scrollTop=45 only its bottom 15px are visible.
      scroller.scrollTop = 45;
      await waitFrames(2);
      await userEvent.hover(getItem(1), { position: { x: 10, y: 20 }, force: true });
      await expect.poll(() => getHighlightedIndex()).toBe(1);
      await waitFrames(2);
      expect(scroller.scrollTop).toBe(45);
    });

    it('scrolls the last item into view when opening with ArrowUp', async () => {
      await render(PopupListConformanceHost, { kind });
      getTrigger().focus();

      await userEvent.keyboard('{ArrowUp}');
      await waitForOpen();

      await expect
        .poll(() => isFullyVisible(getItem(ITEMS.length - 1), getScroller()))
        .toBe(true);
    });

    if (selectable) {
      it('reveals and highlights the selected item when opening', async () => {
        await render(PopupListConformanceHost, {
          kind,
          rootProps: { defaultValue: ITEMS[8] },
        });
        await openWithMouse();

        await expect.poll(() => isFullyVisible(getItem(8), getScroller())).toBe(true);
        await expect.poll(() => getHighlightedIndex()).toBe(8);
      });
    }

    if (homeEnd) {
      it('scrolls the last and first items into view with End and Home', async () => {
        await render(PopupListConformanceHost, { kind });
        await openWithKeyboard();

        await userEvent.keyboard('{End}');
        await expect
          .poll(() => isFullyVisible(getItem(ITEMS.length - 1), getScroller()))
          .toBe(true);

        await userEvent.keyboard('{Home}');
        await expect.poll(() => isFullyVisible(getItem(0), getScroller())).toBe(true);
      });
    }

    it('scrolls the highlighted item into view in both directions, only as far as needed', async () => {
      await render(PopupListConformanceHost, { kind });
      const start = await openWithKeyboard();
      const scroller = getScroller();

      await navigateTo(start, 8);
      await expect.poll(() => isFullyVisible(getItem(8), scroller)).toBe(true);

      // Moving to an item already in view does not scroll.
      const scrollTop = scroller.scrollTop;
      await navigateTo(8, 7);
      await waitFrames(2);
      expect(scroller.scrollTop).toBe(scrollTop);

      // Moving one item past the edge scrolls by about one item rather than recentering.
      await navigateTo(7, 9);
      await expect.poll(() => isFullyVisible(getItem(9), scroller)).toBe(true);
      expect(scroller.scrollTop - scrollTop).toBeLessThanOrEqual(ITEM_HEIGHT + 2);

      await navigateTo(9, 2);
      await expect.poll(() => isFullyVisible(getItem(2), scroller)).toBe(true);
    });

    if (typeahead) {
      it('reveals an item reached by typing its label', async () => {
        await render(PopupListConformanceHost, { kind });
        await openWithKeyboard();

        await userEvent.keyboard('Item 9');

        await expect.poll(() => getHighlightedIndex()).toBe(9);
        await expect.poll(() => isFullyVisible(getItem(9), getScroller())).toBe(true);
      });
    }

    if (listEnd === 'wrap') {
      it('scrolls the first item into view when wrapping past the last item', async () => {
        await render(PopupListConformanceHost, { kind });
        getTrigger().focus();
        await userEvent.keyboard('{ArrowUp}');
        await waitForOpen();
        await expect.poll(() => getHighlightedIndex()).toBe(ITEMS.length - 1);

        await userEvent.keyboard('{ArrowDown}');
        await expect.poll(() => isFullyVisible(getItem(0), getScroller())).toBe(true);
      });
    }

    it(`closes on a real outside click ${modal ? 'that the page underneath does not receive' : 'that reaches the page underneath'}`, async ({
      onTestFinished,
    }) => {
      onTestFinished(resetBrowserPointer);
      const onOutsideClick = vi.fn();
      await render(PopupListConformanceHost, { kind, onOutsideClick });
      await openWithMouse();

      const afterBtn = document.querySelector<HTMLElement>('[data-testid="after"]')!;
      await userEvent.click(afterBtn, { force: true });

      await waitForClosed();
      expect(onOutsideClick).toHaveBeenCalledTimes(modal ? 0 : 1);
    });
  });
}

describePopupListBrowser({
  kind: 'menu',
  itemRole: 'menuitem',
  selectable: false,
  typeahead: true,
  homeEnd: true,
  listEnd: 'wrap',
  modal: true,
});

describePopupListBrowser({
  kind: 'select',
  itemRole: 'option',
  selectable: true,
  typeahead: true,
  homeEnd: true,
  listEnd: 'stop',
  modal: true,
});

describePopupListBrowser({
  kind: 'combobox',
  itemRole: 'option',
  selectable: true,
  typeahead: false,
  homeEnd: false,
  listEnd: 'escape',
  modal: false,
});
