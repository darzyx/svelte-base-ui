import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import type { Attachment } from 'svelte/attachments';
import SelectScrollArrowHost from '../__fixtures__/SelectScrollArrowHost.svelte';

const DEFAULT_ITEM_OFFSETS = [0, 40, 80, 120, 160, 200, 240, 280, 320, 360];

function stubScroller(
  node: HTMLElement,
  geometry: { scrollHeight: number; clientHeight: number },
  readScrollTop: () => number,
  onScrollTopChange: (value: number) => void,
) {
  Object.defineProperty(node, 'scrollTop', {
    configurable: true,
    get: readScrollTop,
    set: onScrollTopChange,
  });
  Object.defineProperty(node, 'scrollHeight', {
    value: geometry.scrollHeight,
    configurable: true,
  });
  Object.defineProperty(node, 'clientHeight', {
    value: geometry.clientHeight,
    configurable: true,
  });
}

function stubItem(node: HTMLElement, offsetTop: number, offsetHeight: number) {
  Object.defineProperty(node, 'offsetTop', { value: offsetTop, configurable: true });
  Object.defineProperty(node, 'offsetHeight', { value: offsetHeight, configurable: true });
}

function collapseArrows() {
  const downArrow = screen.getByTestId('down');
  const upArrow = screen.getByTestId('up');
  Object.defineProperty(downArrow, 'offsetHeight', { value: 0, configurable: true });
  Object.defineProperty(upArrow, 'offsetHeight', { value: 0, configurable: true });
  return { downArrow, upArrow };
}

function hoverArrow(arrow: HTMLElement, direction: 'up' | 'down') {
  fireEvent.mouseMove(arrow, { movementX: 0, movementY: direction === 'down' ? 1 : -1 });
}

describe('<Select.ScrollArrow />', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  function renderScrollableSelect(options: {
    initialScrollTop: number;
    scrollHeight?: number;
    clientHeight?: number;
    itemOffsets?: number[];
    itemHeight?: number;
  }) {
    const {
      initialScrollTop,
      scrollHeight = 400,
      clientHeight = 200,
      itemOffsets = DEFAULT_ITEM_OFFSETS,
      itemHeight = 40,
    } = options;

    let scrollTop = initialScrollTop;
    let scrollWrites = 0;

    const scrollerAttachment: Attachment<HTMLElement> = (node) => {
      stubScroller(
        node,
        { scrollHeight, clientHeight },
        () => scrollTop,
        (value) => {
          scrollWrites += 1;
          scrollTop = value;
        },
      );
    };

    const makeItemAttachment =
      (offsetTop: number): Attachment<HTMLElement> =>
      (node) => {
        stubItem(node, offsetTop, itemHeight);
      };

    render(SelectScrollArrowHost, {
      mode: 'list-scroller',
      itemOffsets,
      scrollerAttachment,
      makeItemAttachment,
    });

    return {
      ...collapseArrows(),
      getScrollTop: () => scrollTop,
      getScrollWrites: () => scrollWrites,
    };
  }

  function renderPopupScroller(options: { initialScrollTop: number; withItems: boolean }) {
    const { initialScrollTop, withItems } = options;
    let scrollTop = initialScrollTop;

    const scrollerAttachment: Attachment<HTMLElement> = (node) => {
      stubScroller(
        node,
        { scrollHeight: 400, clientHeight: 200 },
        () => scrollTop,
        (value) => {
          scrollTop = value;
        },
      );
    };

    const makeItemAttachment =
      (offsetTop: number): Attachment<HTMLElement> =>
      (node) => {
        stubItem(node, offsetTop, 40);
      };

    render(SelectScrollArrowHost, {
      mode: 'popup-scroller',
      itemOffsets: DEFAULT_ITEM_OFFSETS,
      withItems,
      scrollerAttachment,
      makeItemAttachment,
    });

    return { ...collapseArrows(), getScrollTop: () => scrollTop };
  }

  it.each([
    {
      name: 'down arrow snaps hover scrolling to the true bottom when the remaining space is fractional',
      direction: 'down' as const,
      initialScrollTop: 19.5,
      scrollHeight: 100.5,
      clientHeight: 60,
      itemOffsets: [0, 40, 80],
      itemHeight: 20,
      expected: 40.5,
    },
    {
      name: 'down arrow keeps advancing when the next item bottom is fractionally within the visible bottom',
      direction: 'down' as const,
      initialScrollTop: 71.81818389892578,
      scrollHeight: 598,
      clientHeight: 440,
      itemOffsets: [32, 64, 96, 128, 160, 192, 224, 256, 336, 368, 400, 432, 448, 480, 512, 544],
      itemHeight: 32,
      expected: 104,
    },
    {
      name: 'down arrow scrolls to the bottom when trailing content extends past the last item',
      direction: 'down' as const,
      initialScrollTop: 390,
      scrollHeight: 600,
      clientHeight: 200,
      itemOffsets: DEFAULT_ITEM_OFFSETS,
      itemHeight: 40,
      expected: 400,
    },
    {
      name: 'up arrow keeps advancing when the previous item top is fractionally within the visible top',
      direction: 'up' as const,
      initialScrollTop: 72.18181610107422,
      scrollHeight: 598,
      clientHeight: 440,
      itemOffsets: [32, 71.5, 110, 142],
      itemHeight: 32,
      expected: 32,
    },
    {
      name: 'up arrow scrolls to the very top when no earlier item remains to land on',
      direction: 'up' as const,
      initialScrollTop: 100,
      scrollHeight: 600,
      clientHeight: 200,
      itemOffsets: [300, 340, 380],
      itemHeight: 40,
      expected: 0,
    },
  ])('$name', ({ direction, expected, ...geometry }) => {
    const { downArrow, upArrow, getScrollTop } = renderScrollableSelect(geometry);

    hoverArrow(direction === 'down' ? downArrow : upArrow, direction);
    vi.advanceTimersByTime(40);

    expect(getScrollTop()).toBe(expected);
  });

  it('does not start auto-scrolling for a mouse move that did not move the pointer', () => {
    const { downArrow, getScrollTop } = renderScrollableSelect({ initialScrollTop: 0 });

    fireEvent.mouseMove(downArrow, { movementX: 0, movementY: 0 });
    vi.advanceTimersByTime(400);

    expect(getScrollTop()).toBe(0);
  });

  it('does not let continuous pointer movement postpone the scheduled scroll', () => {
    const { downArrow, getScrollTop } = renderScrollableSelect({ initialScrollTop: 0 });

    fireEvent.mouseMove(downArrow, { movementX: 0, movementY: 1 });
    vi.advanceTimersByTime(30);

    fireEvent.mouseMove(downArrow, { movementX: 1, movementY: 1 });
    vi.advanceTimersByTime(15);

    expect(getScrollTop()).toBe(40);
  });

  it('stops auto-scrolling once the pointer leaves the arrow', () => {
    const { downArrow, getScrollTop } = renderScrollableSelect({ initialScrollTop: 0 });

    hoverArrow(downArrow, 'down');
    vi.advanceTimersByTime(40);

    expect(getScrollTop()).toBe(40);

    fireEvent.mouseLeave(downArrow);
    vi.advanceTimersByTime(400);

    expect(getScrollTop()).toBe(40);
  });

  it('snaps a sub-pixel offset to the exact top edge and then stops scrolling', () => {
    const { upArrow, getScrollTop, getScrollWrites } = renderScrollableSelect({
      initialScrollTop: 0.4,
    });

    hoverArrow(upArrow, 'up');
    vi.advanceTimersByTime(40);

    expect(getScrollTop()).toBe(0);

    const writesAtEdge = getScrollWrites();

    vi.advanceTimersByTime(400);

    expect(getScrollTop()).toBe(0);
    expect(getScrollWrites()).toBe(writesAtEdge);
  });

  it('scrolls the popup itself when no Select.List is rendered', () => {
    const { downArrow, getScrollTop } = renderPopupScroller({
      initialScrollTop: 0,
      withItems: true,
    });

    hoverArrow(downArrow, 'down');
    vi.advanceTimersByTime(40);

    expect(getScrollTop()).toBe(40);
  });

  it.each(['up' as const, 'down' as const])(
    'reflects scrollability on the %s arrow when the popup has no registered items',
    async (direction) => {
      const { downArrow, upArrow } = renderPopupScroller({
        initialScrollTop: 100,
        withItems: false,
      });
      const arrow = direction === 'down' ? downArrow : upArrow;

      hoverArrow(arrow, direction);
      await vi.advanceTimersByTimeAsync(40);

      expect(arrow).toHaveAttribute('data-visible');
    },
  );

  it('hides the arrow when an item-less popup is already scrolled to its edge', async () => {
    const { downArrow } = renderPopupScroller({ initialScrollTop: 200, withItems: false });

    hoverArrow(downArrow, 'down');
    await vi.advanceTimersByTimeAsync(40);

    expect(downArrow).not.toHaveAttribute('data-visible');
  });

  it('ignores pointer interaction when the arrow has no scrollable popup', () => {
    render(SelectScrollArrowHost, { mode: 'no-popup' });

    hoverArrow(screen.getByTestId('down'), 'down');

    expect(() => vi.advanceTimersByTime(400)).not.toThrow();
  });
});
