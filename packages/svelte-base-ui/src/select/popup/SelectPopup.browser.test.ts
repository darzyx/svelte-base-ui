import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { platform } from '../../utils/platform/index.js';
import SelectPopupBrowserHost from '../__fixtures__/SelectPopupBrowserHost.svelte';

afterEach(() => {
  cleanup();
});

const createRect = (left: number, top: number, width: number, height: number) => ({
  x: left,
  y: top,
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  toJSON: () => ({}),
});

describe('<Select.Popup /> browser', () => {
  it('keeps alignItemWithTrigger active at browser zoom', async () => {
    const docEl = document.documentElement;
    const previousZoom = docEl.style.zoom;

    try {
      docEl.style.zoom = '0.9';
      render(SelectPopupBrowserHost, { mode: 'zoom' });

      await waitFor(() => {
        expect(screen.getByTestId('positioner')).toHaveAttribute('data-side', 'none');
      });
    } finally {
      docEl.style.zoom = previousZoom;
    }
  });

  it('aligns the selected item with the trigger inline start in ltr', async () => {
    render(SelectPopupBrowserHost, { mode: 'ltr' });

    const positioner = screen.getByTestId('positioner');
    const value = screen.getByTestId('value');
    const itemText = screen.getByTestId('item-text');

    await waitFor(() => {
      expect(positioner).toHaveAttribute('data-side', 'none');
    });
    await waitFor(() => {
      expect(
        Math.abs(value.getBoundingClientRect().left - itemText.getBoundingClientRect().left),
      ).toBeLessThan(1);
    });
  });

  it('aligns the selected item with the trigger inline start in ltr when popup padding shifts the item text', async () => {
    render(SelectPopupBrowserHost, { mode: 'ltr-padding' });

    const positioner = screen.getByTestId('positioner');
    const value = screen.getByTestId('value');
    const itemText = screen.getByTestId('item-text');

    await waitFor(() => {
      expect(positioner).toHaveAttribute('data-side', 'none');
    });
    await waitFor(() => {
      expect(
        Math.abs(value.getBoundingClientRect().left - itemText.getBoundingClientRect().left),
      ).toBeLessThan(1);
    });
  });

  it('aligns the selected item with the trigger inline end in rtl', async () => {
    render(SelectPopupBrowserHost, { mode: 'rtl' });

    const positioner = screen.getByTestId('positioner');
    const value = screen.getByTestId('value');
    const itemText = screen.getByTestId('item-text');

    await waitFor(() => {
      expect(positioner).toHaveAttribute('data-side', 'none');
    });
    await waitFor(() => {
      expect(
        Math.abs(value.getBoundingClientRect().right - itemText.getBoundingClientRect().right),
      ).toBeLessThan(1);
    });
  });

  it('aligns the popup with the trigger inline end in rtl when no selected item text is available', async () => {
    render(SelectPopupBrowserHost, { mode: 'rtl-no-text' });

    const trigger = screen.getByTestId('trigger');
    const positioner = screen.getByTestId('positioner');

    await waitFor(() => {
      expect(positioner).toHaveAttribute('data-side', 'none');
    });
    await waitFor(() => {
      expect(
        Math.abs(
          trigger.getBoundingClientRect().right - positioner.getBoundingClientRect().right,
        ),
      ).toBeLessThan(1);
    });
  });

  it('keeps item text aligned with the trigger after reopening', async () => {
    function getCenterY(rect: DOMRect) {
      return rect.top + rect.height / 2;
    }

    const user = userEvent.setup();
    render(SelectPopupBrowserHost, { mode: 'reopen-align' });

    const trigger = screen.getByTestId('trigger');

    async function expectItemAligned(testId: string) {
      const value = screen.getByTestId('value');
      const itemText = screen.getByTestId(testId);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByTestId('positioner')).toHaveAttribute('data-side', 'none');
      });
      await waitFor(() => {
        expect(
          Math.abs(
            getCenterY(value.getBoundingClientRect()) -
              getCenterY(itemText.getBoundingClientRect()),
          ),
        ).toBeLessThan(1);
      });
    }

    await user.click(trigger);
    await expectItemAligned('first-item-text');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));

    await user.click(trigger);
    await expectItemAligned('first-item-text');

    await user.click(screen.getByTestId('selected-item-text'));
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));

    await user.click(trigger);
    await expectItemAligned('selected-item-text');
  });

  describe('rtl alignment', () => {
    it('aligns the selected item with the trigger inline end on first open in the docs-style rtl layout', async () => {
      const user = userEvent.setup();
      render(SelectPopupBrowserHost, { mode: 'rtl-docs' });

      await user.click(screen.getByRole('combobox'));

      const positioner = await screen.findByTestId('positioner');
      const value = screen.getByTestId('value');
      const itemText = screen.getByTestId('item-text');

      await waitFor(() => {
        expect(positioner).toHaveAttribute('data-side', 'none');
        expect(positioner.style.left).not.toBe('');
      });
      await waitFor(() => {
        expect(
          Math.abs(value.getBoundingClientRect().right - itemText.getBoundingClientRect().right),
        ).toBeLessThan(1);
      });
    });

    it('seeds anchor width from the custom anchor on first open', async () => {
      const user = userEvent.setup();
      render(SelectPopupBrowserHost, { mode: 'rtl-docs', useCustomAnchor: true });

      await user.click(screen.getByRole('combobox'));

      const positioner = await screen.findByTestId('positioner');

      await waitFor(() => {
        expect(positioner).toHaveAttribute('data-side', 'none');
        expect(positioner.style.left).not.toBe('');
      });
      await waitFor(() => {
        expect(positioner.style.getPropertyValue('--anchor-width')).toBe('240px');
      });
    });
  });

  it('keeps scrolling the aligned list at browser zoom after the popup fills the available height', async () => {
    const docEl = document.documentElement;
    const previousZoom = docEl.style.zoom;

    try {
      docEl.style.zoom = '0.9';
      render(SelectPopupBrowserHost, { mode: 'zoom-scroll' });

      const positioner = screen.getByTestId('positioner');
      const list = screen.getByTestId('list');

      await waitFor(() => {
        expect(positioner).toHaveAttribute('data-side', 'none');
        expect(positioner.style.left).not.toBe('');
      });

      let scrollTop = 0;

      Object.defineProperty(positioner, 'getBoundingClientRect', {
        value: () => createRect(10, 0, 108, 202.984375),
        configurable: true,
      });
      Object.defineProperty(list, 'scrollTop', {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => {
          scrollTop = value;
        },
      });
      Object.defineProperty(list, 'scrollHeight', {
        value: 598,
        configurable: true,
      });
      Object.defineProperty(list, 'clientHeight', {
        value: 226,
        configurable: true,
      });

      positioner.style.height = '225.538px';
      positioner.style.bottom = '0px';

      list.scrollTop = 14;
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('226px');
      });
      expect(scrollTop).toBe(14);
    } finally {
      docEl.style.zoom = previousZoom;
    }
  });

  it('treats short popups as top-positioned when maxScrollTop is off by 1px', async () => {
    const docEl = document.documentElement;
    const clientHeightDescriptor = Object.getOwnPropertyDescriptor(docEl, 'clientHeight');
    const clientWidthDescriptor = Object.getOwnPropertyDescriptor(docEl, 'clientWidth');

    const restoreDescriptor = (
      target: object,
      property: 'clientHeight' | 'clientWidth',
      descriptor: PropertyDescriptor | undefined,
    ) => {
      if (descriptor) {
        Object.defineProperty(target, property, descriptor);
      } else {
        delete (target as Record<string, unknown>)[property];
      }
    };

    try {
      Object.defineProperty(docEl, 'clientHeight', { value: 646, configurable: true });
      Object.defineProperty(docEl, 'clientWidth', { value: 300, configurable: true });

      render(SelectPopupBrowserHost, {
        mode: 'short-popup-1px',
        onTriggerNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'offsetWidth', { value: 80, configurable: true });
          Object.defineProperty(node, 'offsetHeight', { value: 30, configurable: true });
          Object.defineProperty(node, 'getBoundingClientRect', {
            value: () => createRect(10, 170.3793487548828, 80, 30),
            configurable: true,
          });
        },
        onPositionerNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'getBoundingClientRect', {
            value: () => createRect(10, 0, 108, 63.96739196777344),
            configurable: true,
          });
        },
        onPopupNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'scrollHeight', { value: 64, configurable: true });
          Object.defineProperty(node, 'clientHeight', { value: 63, configurable: true });
        },
      });

      const positioner = screen.getByTestId('positioner');

      await waitFor(() => {
        expect({
          side: positioner.getAttribute('data-side'),
          hasTop: positioner.style.top !== '',
          bottom: positioner.style.bottom,
        }).toEqual({ side: 'none', hasTop: true, bottom: '' });
      });
    } finally {
      restoreDescriptor(docEl, 'clientHeight', clientHeightDescriptor);
      restoreDescriptor(docEl, 'clientWidth', clientWidthDescriptor);
    }
  });

  it('keeps alignItemWithTrigger active when the aligned height is fractionally below minHeight', async () => {
    const docEl = document.documentElement;
    const clientHeightDescriptor = Object.getOwnPropertyDescriptor(docEl, 'clientHeight');
    const clientWidthDescriptor = Object.getOwnPropertyDescriptor(docEl, 'clientWidth');

    const restoreDescriptor = (
      target: object,
      property: 'clientHeight' | 'clientWidth',
      descriptor: PropertyDescriptor | undefined,
    ) => {
      if (descriptor) {
        Object.defineProperty(target, property, descriptor);
      } else {
        delete (target as Record<string, unknown>)[property];
      }
    };

    try {
      Object.defineProperty(docEl, 'clientHeight', { value: 646, configurable: true });
      Object.defineProperty(docEl, 'clientWidth', { value: 300, configurable: true });

      render(SelectPopupBrowserHost, {
        mode: 'fractional-min-height',
        onTriggerNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'offsetWidth', { value: 80, configurable: true });
          Object.defineProperty(node, 'offsetHeight', { value: 30, configurable: true });
          Object.defineProperty(node, 'getBoundingClientRect', {
            value: () => createRect(10, 170.3793487548828, 80, 30),
            configurable: true,
          });
        },
        onPositionerNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'getBoundingClientRect', {
            value: () => createRect(10, 0, 108, 63.96739196777344),
            configurable: true,
          });
        },
        onPopupNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'scrollHeight', { value: 64, configurable: true });
          Object.defineProperty(node, 'clientHeight', { value: 63, configurable: true });
        },
      });

      await waitFor(() => {
        expect(screen.getByTestId('positioner')).toHaveAttribute('data-side', 'none');
      });
    } finally {
      restoreDescriptor(docEl, 'clientHeight', clientHeightDescriptor);
      restoreDescriptor(docEl, 'clientWidth', clientWidthDescriptor);
    }
  });

  describe('aligned popup scroll resizing', () => {
    const docEl = document.documentElement;
    const restores: Array<() => void> = [];

    function stubProperty(target: object, property: string, value: unknown) {
      const descriptor = Object.getOwnPropertyDescriptor(target, property);
      Object.defineProperty(target, property, { value, configurable: true });
      restores.push(() => {
        if (descriptor) {
          Object.defineProperty(target, property, descriptor);
        } else {
          delete (target as Record<string, unknown>)[property];
        }
      });
    }

    function stubRect(node: HTMLElement, left: number, top: number, width: number, height: number) {
      stubProperty(node, 'getBoundingClientRect', () => createRect(left, top, width, height));
      stubProperty(node, 'offsetWidth', width);
      stubProperty(node, 'offsetHeight', height);
    }

    afterEach(() => {
      while (restores.length > 0) {
        restores.pop()!();
      }
    });

    async function renderAligned(options: {
      viewportHeight: number;
      triggerTop: number;
      positionerHeight: number;
      listScrollHeight: number;
      listClientHeight: number;
      selectedTextTop?: number;
      popupMaxHeight?: string;
      uncontrolledOpen?: boolean;
    }) {
      const {
        viewportHeight,
        triggerTop,
        positionerHeight,
        listScrollHeight,
        listClientHeight,
        selectedTextTop,
        popupMaxHeight = 'none',
        uncontrolledOpen = false,
      } = options;

      stubProperty(docEl, 'clientHeight', viewportHeight);
      stubProperty(docEl, 'clientWidth', 400);

      let listScrollTop = 0;

      render(SelectPopupBrowserHost, {
        mode: 'aligned-scroll',
        popupMaxHeight,
        uncontrolledOpen,
        onTriggerNode: (node: HTMLElement) => stubRect(node, 10, triggerTop, 80, 30),
        onValueNode: (node: HTMLElement) => stubRect(node, 10, triggerTop, 60, 30),
        onPositionerNode: (node: HTMLElement) => stubRect(node, 10, 0, 108, positionerHeight),
        onListNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'scrollTop', {
            configurable: true,
            get: () => listScrollTop,
            set: (value: number) => {
              listScrollTop = value;
            },
          });
          stubProperty(node, 'scrollHeight', listScrollHeight);
          stubProperty(node, 'clientHeight', listClientHeight);
        },
        onSelectedTextNode: (node: HTMLElement) => {
          if (selectedTextTop != null) {
            stubRect(node, 10, selectedTextTop, 80, 30);
          }
        },
      });

      const positioner = screen.getByTestId('positioner');
      const list = screen.getByTestId('list');

      await waitFor(() => {
        expect(positioner).toHaveAttribute('data-side', 'none');
        expect(positioner.style.left).not.toBe('');
      });

      return {
        positioner,
        list,
        getListScrollTop: () => listScrollTop,
        setListScrollTop: (value: number) => {
          listScrollTop = value;
        },
      };
    }

    it('anchors the popup to the viewport bottom when the selection sits near the list top', async () => {
      const { positioner } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });
      expect(positioner.style.top).toBe('');
    });

    it('grows a bottom-anchored popup as the list is scrolled and re-pins it to the top', async () => {
      const { positioner, list, getListScrollTop, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      setListScrollTop(100);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('300px');
      });
      expect(getListScrollTop()).toBe(0);
    });

    it('consumes a sub-pixel overscroll into the popup height', async () => {
      const { positioner, list, getListScrollTop, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      setListScrollTop(0.5);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('200.5px');
      });
      expect(getListScrollTop()).toBe(0);
    });

    it('leaves the popup height alone when the list is already at the anchored edge', async () => {
      const { positioner, list, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      const heightBefore = positioner.style.height;

      setListScrollTop(0);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe(heightBefore);
      });
    });

    it('grows a top-anchored popup upward and keeps the list pinned to the bottom', async () => {
      const { positioner, list, getListScrollTop, setListScrollTop } = await renderAligned({
        viewportHeight: 400,
        triggerTop: 200,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 300,
        selectedTextTop: 300,
      });

      await waitFor(() => {
        expect(positioner.style.top).toBe('0px');
      });
      expect(positioner.style.bottom).toBe('');

      setListScrollTop(0);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('300px');
      });
      expect(getListScrollTop()).toBe(100);
    });

    it('stops growing a top-anchored popup once it fills the available height', async () => {
      const { positioner, list, setListScrollTop } = await renderAligned({
        viewportHeight: 400,
        triggerTop: 200,
        positionerHeight: 300,
        listScrollHeight: 400,
        listClientHeight: 300,
        selectedTextTop: 300,
      });

      await waitFor(() => {
        expect(positioner.style.top).toBe('0px');
      });

      setListScrollTop(0);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('380px');
      });

      setListScrollTop(50);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('380px');
      });
    });

    it('pins a top-anchored popup that already fills the viewport to the end of the list', async () => {
      const { positioner, list, getListScrollTop, setListScrollTop } = await renderAligned({
        viewportHeight: 400,
        triggerTop: 200,
        positionerHeight: 380,
        listScrollHeight: 400,
        listClientHeight: 300,
        selectedTextTop: 300,
      });

      await waitFor(() => {
        expect(positioner.style.top).toBe('0px');
      });

      const heightBefore = positioner.style.height;

      setListScrollTop(100);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(getListScrollTop()).toBe(100);
      });
      expect(positioner.style.height).toBe(heightBefore);

      setListScrollTop(99.5);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe(heightBefore);
      });
      expect(getListScrollTop()).toBe(99.5);
    });

    it('stops resizing once a max-height constrained popup is fully grown', async () => {
      const { positioner, list, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
        popupMaxHeight: '100px',
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      const heightBefore = positioner.style.height;

      setListScrollTop(100);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe(heightBefore);
      });
    });

    it('treats a zero max-height as unconstrained rather than collapsing the popup', async () => {
      const { positioner, list, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
        popupMaxHeight: '0px',
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      setListScrollTop(100);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('300px');
      });
    });

    it('centers the transform origin when the positioner has no measurable height', async () => {
      const { positioner } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 0,
        listScrollHeight: 400,
        listClientHeight: 200,
        selectedTextTop: 100,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      expect(screen.getByTestId('popup').style.getPropertyValue('--transform-origin')).toBe(
        '50% 50%',
      );
    });

    it('never applies a non-positive height when the viewport collapses below the margins', async () => {
      const { positioner, list, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      const heightBefore = positioner.style.height;

      stubProperty(docEl, 'clientHeight', 20);

      setListScrollTop(100);
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe(heightBefore);
      });
    });

    it('ignores a pinch-zoomed visual viewport outside WebKit', async () => {
      const { visualViewport } = window;
      if (visualViewport) {
        stubProperty(visualViewport, 'scale', 1.5);
      }

      if (platform.engine.webkit) {
        // On WebKit, pinch-zoomed visual viewport intentionally disables alignItemWithTrigger
        stubProperty(docEl, 'clientHeight', 720);
        stubProperty(docEl, 'clientWidth', 400);
        render(SelectPopupBrowserHost, {
          mode: 'aligned-scroll',
          onTriggerNode: (node: HTMLElement) => stubRect(node, 10, 300, 80, 30),
          onValueNode: (node: HTMLElement) => stubRect(node, 10, 300, 60, 30),
          onPositionerNode: (node: HTMLElement) => stubRect(node, 10, 0, 108, 200),
          onListNode: (node: HTMLElement) => {
            stubProperty(node, 'scrollHeight', 400);
            stubProperty(node, 'clientHeight', 200);
          },
        });
        const positioner = screen.getByTestId('positioner');
        await waitFor(() => {
          expect(positioner).not.toHaveAttribute('data-side', 'none');
        });
        return;
      }

      const { positioner } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner).toHaveAttribute('data-side', 'none');
        expect(positioner.style.left).not.toBe('');
      });
    });

    it('ignores scroll events bubbling to the popup while a Select.List owns scrolling', async () => {
      const { positioner, list, setListScrollTop } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      const heightBefore = positioner.style.height;

      const popup = screen.getByTestId('popup');
      Object.defineProperty(popup, 'scrollTop', { value: 50, configurable: true });
      Object.defineProperty(popup, 'scrollHeight', { value: 400, configurable: true });
      Object.defineProperty(popup, 'clientHeight', { value: 200, configurable: true });

      setListScrollTop(100);
      fireEvent.scroll(popup);

      await waitFor(() => {
        expect(positioner.style.height).toBe(heightBefore);
      });

      fireEvent.scroll(list);

      await waitFor(() => {
        expect(positioner.style.height).toBe('300px');
      });
    });

    it('grows the popup when it is itself the scroll container', async () => {
      stubProperty(docEl, 'clientHeight', 720);
      stubProperty(docEl, 'clientWidth', 400);

      let popupScrollTop = 0;

      render(SelectPopupBrowserHost, {
        mode: 'popup-self-scroller',
        onTriggerNode: (node: HTMLElement) => stubRect(node, 10, 300, 80, 30),
        onValueNode: (node: HTMLElement) => stubRect(node, 10, 300, 60, 30),
        onPositionerNode: (node: HTMLElement) => stubRect(node, 10, 0, 108, 200),
        onPopupNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'scrollTop', {
            configurable: true,
            get: () => popupScrollTop,
            set: (value: number) => {
              popupScrollTop = value;
            },
          });
          stubProperty(node, 'scrollHeight', 400);
          stubProperty(node, 'clientHeight', 200);
        },
      });

      const positioner = screen.getByTestId('positioner');
      const popup = screen.getByTestId('popup');

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      popupScrollTop = 100;
      fireEvent.scroll(popup);

      await waitFor(() => {
        expect(positioner.style.height).toBe('300px');
      });
      expect(popupScrollTop).toBe(0);
    });

    it('closes the aligned popup when the window is resized', async () => {
      const { positioner } = await renderAligned({
        viewportHeight: 720,
        triggerTop: 300,
        positionerHeight: 200,
        listScrollHeight: 400,
        listClientHeight: 200,
        uncontrolledOpen: true,
      });

      await waitFor(() => {
        expect(positioner.style.bottom).toBe('0px');
      });

      fireEvent(window, new UIEvent('resize'));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
    });
  });
});
