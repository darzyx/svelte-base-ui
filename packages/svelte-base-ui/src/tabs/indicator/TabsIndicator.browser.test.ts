import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { getCssDimensions } from '../../utils/getCssDimensions.js';
import type { StyleProperties } from '../../types/index.js';
import { tabsIndicatorPrehydrationScript } from './prehydrationScript.js';
import TabsIndicatorUpstreamHost from './__fixtures__/TabsIndicatorUpstreamHost.svelte';

function expectSize(actual: string, expected: number): void {
  const actualNumber = parseFloat(actual);
  expect(Math.abs(actualNumber - expected)).toBeLessThanOrEqual(0.01);
}

function expectBubblePositionVariables(
  bubble: HTMLElement,
  tabList: HTMLElement,
  activeTab: HTMLElement,
): void {
  const tabRect = activeTab.getBoundingClientRect();
  const tabListRect = tabList.getBoundingClientRect();
  const { width: tabWidth, height: tabHeight } = getCssDimensions(activeTab);
  const { width: tabListWidth, height: tabListHeight } = getCssDimensions(tabList);
  const scaleX = tabListWidth > 0 ? tabListRect.width / tabListWidth : 1;
  const scaleY = tabListHeight > 0 ? tabListRect.height / tabListHeight : 1;

  const relativeLeft =
    (tabRect.left - tabListRect.left) / scaleX + tabList.scrollLeft - tabList.clientLeft;
  const relativeTop =
    (tabRect.top - tabListRect.top) / scaleY + tabList.scrollTop - tabList.clientTop;
  const relativeRight = tabList.scrollWidth - relativeLeft - tabWidth;
  const relativeBottom = tabList.scrollHeight - relativeTop - tabHeight;

  const bubbleComputedStyle = window.getComputedStyle(bubble);
  const actualLeft = bubbleComputedStyle.getPropertyValue('--active-tab-left');
  const actualRight = bubbleComputedStyle.getPropertyValue('--active-tab-right');
  const actualTop = bubbleComputedStyle.getPropertyValue('--active-tab-top');
  const actualBottom = bubbleComputedStyle.getPropertyValue('--active-tab-bottom');
  const actualWidth = bubbleComputedStyle.getPropertyValue('--active-tab-width');
  const actualHeight = bubbleComputedStyle.getPropertyValue('--active-tab-height');

  expectSize(actualLeft, relativeLeft);
  expectSize(actualRight, relativeRight);
  expectSize(actualTop, relativeTop);
  expectSize(actualBottom, relativeBottom);
  expectSize(actualWidth, tabWidth);
  expectSize(actualHeight, tabHeight);
}

async function waitForEdgesToMatch(
  edge: 'left' | 'top' | 'right' | 'bottom',
  bubble: HTMLElement,
  activeTab: HTMLElement,
): Promise<void> {
  await expect
    .poll(() => {
      const bubbleRect = bubble.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      return Math.abs(bubbleRect[edge] - tabRect[edge]);
    })
    .toBeLessThanOrEqual(1);
}

async function waitForBubbleToOverlapActiveTab(
  bubble: HTMLElement,
  activeTab: HTMLElement,
): Promise<void> {
  await waitForEdgesToMatch('left', bubble, activeTab);
  await waitForEdgesToMatch('top', bubble, activeTab);
  await waitForEdgesToMatch('right', bubble, activeTab);
  await waitForEdgesToMatch('bottom', bubble, activeTab);
}

function renderTransformedTabs(
  wrapperStyle: StyleProperties,
  tabsListStyle: StyleProperties = { display: 'flex', position: 'relative' },
) {
  return render(TabsIndicatorUpstreamHost, {
    mode: 'transformed',
    wrapperStyle,
    tabsListStyle,
  });
}

describe('<Tabs.Indicator /> (browser)', () => {
  describe('rendering', () => {
    it('should not render when no tab is active', async () => {
      await render(TabsIndicatorUpstreamHost, { mode: 'null' });

      expect(document.querySelector('[data-testid="bubble"]')).toBe(null);
    });

    it('should set CSS variables corresponding to the active tab', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'basic', value: 2 });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
      const activeTab = tabs[1];
      const tabList = screen.getByRole('tablist').element() as HTMLElement;

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);
    });

    it('should update the position and movement variables when the active tab changes', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'basic', value: 2 });

      await screen.rerender({ mode: 'basic', value: 3 });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
      const tabList = screen.getByRole('tablist').element() as HTMLElement;

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, tabs[2]);
          return true;
        })
        .toBe(true);

      await screen.rerender({ mode: 'basic', value: 1 });

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, tabs[0]);
          return true;
        })
        .toBe(true);
    });

    it('should update the position variables when the tab list is resized', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'resize',
        rootStyle: { width: '400px' },
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[0];
      const tabList = screen.getByRole('tablist').element() as HTMLElement;

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);

      await screen.rerender({
        mode: 'resize',
        rootStyle: { width: '800px' },
      });

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);
    });

    it('should account for scroll and border when the tab list is transformed', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'transformed-scroll' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabList = screen.getByTestId('tab-list').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      tabList.scrollLeft = 80;

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);
    });

    it('accounts for a scrolled container between the tab list and the active tab', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'inner-scroller' });

      const scroller = screen.getByTestId('scroller').element() as HTMLElement;
      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      scroller.scrollLeft = 40;
      activeTab.style.width = '84px';

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
    });

    it('overlays the active tab when an ancestor has a 2D rotation', async () => {
      const screen = await renderTransformedTabs({ transform: 'rotate(40deg)' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
      expect(bubble).not.toHaveAttribute('hidden');
    });

    it('overlays the active tab when an ancestor has a size-preserving flip', async () => {
      const screen = await renderTransformedTabs({ transform: 'scaleX(-1)' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
      expect(bubble).not.toHaveAttribute('hidden');
    });

    it('sets transformed offsets relative to the tab list when the list is not the offset parent', async () => {
      const screen = await renderTransformedTabs(
        { position: 'relative', transform: 'rotate(40deg)' },
        { display: 'flex', marginLeft: '40px' },
      );

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;

      await expect
        .poll(() => {
          const s = window.getComputedStyle(bubble);
          expectSize(s.getPropertyValue('--active-tab-left'), 160);
          expectSize(s.getPropertyValue('--active-tab-top'), 0);
          return true;
        })
        .toBe(true);
    });

    it('overlays the active tab when an ancestor uses the rotate longhand', async () => {
      const screen = await renderTransformedTabs({ rotate: '40deg' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
      expect(bubble).not.toHaveAttribute('hidden');
    });

    it('overlays the active tab when an ancestor uses a flipping scale longhand', async () => {
      const screen = await renderTransformedTabs({ scale: '-1 1' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
      expect(bubble).not.toHaveAttribute('hidden');
    });

    it('overlays the active tab when an ancestor has a 3D rotation (#4837)', async () => {
      const screen = await renderTransformedTabs({
        transform: 'perspective(600px) rotateY(35deg)',
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
      expect(bubble).not.toHaveAttribute('hidden');
    });

    it('follows the active tab when it has its own transform translation', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'tab-transform',
        tab3Style: {
          width: '80px',
          height: '32px',
          transform: 'translateX(12px) translateY(4px)',
        },
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
    });

    it('follows the active tab when it uses the translate longhand', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'tab-transform',
        tab3Style: {
          width: '80px',
          height: '32px',
          translate: '12px 4px',
        },
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
    });

    it('follows the active tab when the translate longhand uses percentages', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'tab-transform',
        tab3Style: {
          width: '80px',
          height: '32px',
          translate: '50% 25%',
        },
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[2];

      await waitForBubbleToOverlapActiveTab(bubble, activeTab);
    });

    it('updates position when a different tab resizes', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'sibling-resize' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabList = screen.getByTestId('tab-list').element() as HTMLElement;
      const firstTab = screen.getByTestId('first-tab').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[1];

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);

      firstTab.setAttribute('style', 'width: 140px; flex-shrink: 0;');

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);
    });

    it('keeps observing a tab whose rendered element type changes', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'swap-element',
        asAnchor: false,
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabList = screen.getByTestId('tab-list').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[1];

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);

      await screen.rerender({ mode: 'swap-element', asAnchor: true });

      const swappedTab = screen.getByTestId('first-tab').element() as HTMLElement;
      expect(swappedTab.tagName).toBe('A');

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      swappedTab.setAttribute('style', 'width: 160px; flex-shrink: 0;');

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble, tabList, activeTab);
          return true;
        })
        .toBe(true);
    });

    it('falls back to offset positions when the tab list is scaled to zero', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'scale-zero' });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[1];

      await expect
        .poll(() => {
          const s = window.getComputedStyle(bubble);
          expectSize(s.getPropertyValue('--active-tab-left'), activeTab.offsetLeft);
          return true;
        })
        .toBe(true);

      const s = window.getComputedStyle(bubble);
      expectSize(s.getPropertyValue('--active-tab-top'), activeTab.offsetTop);
      expectSize(s.getPropertyValue('--active-tab-width'), 100);
      expect(bubble).not.toHaveAttribute('hidden');
    });

    it('updates position when a new tab is inserted and then resized', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'insert-tab',
        insertedTabWidth: null,
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabList = screen.getByTestId('tab-list').element() as HTMLElement;

      await expect
        .poll(() => {
          const selectedTab = document.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]',
          )!;
          expectBubblePositionVariables(bubble, tabList, selectedTab);
          return true;
        })
        .toBe(true);

      await screen.rerender({ mode: 'insert-tab', insertedTabWidth: 60 });

      const insertedTab = screen.getByTestId('inserted-tab').element() as HTMLElement;

      await expect
        .poll(() => {
          const selectedTab = document.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]',
          )!;
          expectBubblePositionVariables(bubble, tabList, selectedTab);
          return true;
        })
        .toBe(true);

      insertedTab.setAttribute('style', 'width: 120px; flex-shrink: 0;');

      await expect
        .poll(() => {
          const selectedTab = document.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]',
          )!;
          expectBubblePositionVariables(bubble, tabList, selectedTab);
          return true;
        })
        .toBe(true);
    });

    it('updates all indicators when a different tab resizes', async () => {
      const screen = await render(TabsIndicatorUpstreamHost, { mode: 'multi-indicator' });

      const bubble1 = screen.getByTestId('bubble-1').element() as HTMLElement;
      const bubble2 = screen.getByTestId('bubble-2').element() as HTMLElement;
      const tabList = screen.getByTestId('tab-list').element() as HTMLElement;
      const firstTab = screen.getByTestId('first-tab').element() as HTMLElement;
      const activeTab = document.querySelectorAll<HTMLElement>('[role="tab"]')[1];

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble1, tabList, activeTab);
          expectBubblePositionVariables(bubble2, tabList, activeTab);
          return true;
        })
        .toBe(true);

      firstTab.setAttribute('style', 'width: 140px; flex-shrink: 0;');

      await expect
        .poll(() => {
          expectBubblePositionVariables(bubble1, tabList, activeTab);
          expectBubblePositionVariables(bubble2, tabList, activeTab);
          return true;
        })
        .toBe(true);
    });

    it('perf: single tab resize does not fan out excessive indicator rerenders', async () => {
      const renderIndicatorSpy = vi.fn();

      const screen = await render(TabsIndicatorUpstreamHost, {
        mode: 'perf',
        onRenderSpy: renderIndicatorSpy,
      });

      const bubble = screen.getByTestId('bubble').element() as HTMLElement;
      const tabList = screen.getByTestId('tab-list').element() as HTMLElement;

      await expect
        .poll(() => {
          const selectedTab = document.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]',
          )!;
          expectBubblePositionVariables(bubble, tabList, selectedTab);
          return true;
        })
        .toBe(true);

      const firstTab = screen.getByTestId('tab-1').element() as HTMLElement;
      const initialRenderCount = renderIndicatorSpy.mock.calls.length;
      firstTab.setAttribute('style', 'width: 180px; flex-shrink: 0;');

      await expect
        .poll(() => {
          const selectedTab = document.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]',
          )!;
          expectBubblePositionVariables(bubble, tabList, selectedTab);
          return true;
        })
        .toBe(true);

      expect(renderIndicatorSpy.mock.calls.length - initialRenderCount).toBeLessThan(5);
    });
  });

  describe('pre-hydration script execution', () => {
    let host: HTMLDivElement;

    afterEach(() => {
      host?.remove();
    });

    function renderServerMarkup({
      hidden = false,
      activeTabStyle = 'width: 100px; height: 40px;',
    } = {}) {
      host = document.createElement('div');
      if (hidden) {
        host.style.display = 'none';
      }
      host.innerHTML =
        '<div role="tablist" style="width: 300px; height: 40px; position: relative;">' +
        `<button data-active style="${activeTabStyle} padding: 0; border: 0;">One</button>` +
        '<button style="width: 100px; height: 40px; padding: 0; border: 0;">Two</button>' +
        '<span hidden></span>' +
        '</div>';
      document.body.appendChild(host);

      const tabsList = host.querySelector<HTMLElement>('[role="tablist"]')!;
      const activeTab = host.querySelector<HTMLElement>('[data-active]')!;
      const indicator = host.querySelector<HTMLElement>('span')!;

      const scriptElement = document.createElement('script');
      scriptElement.textContent = tabsIndicatorPrehydrationScript;
      indicator.after(scriptElement);

      return { tabsList, activeTab, indicator };
    }

    it('positions the indicator once a hidden streamed segment becomes visible', async () => {
      const { activeTab, indicator } = renderServerMarkup({ hidden: true });

      expect(indicator).toHaveAttribute('hidden');
      host.style.display = '';

      await expect.poll(() => indicator.hasAttribute('hidden')).toBe(false);
      expect(getComputedStyle(indicator).getPropertyValue('--active-tab-width')).toBe(
        `${activeTab.offsetWidth}px`,
      );
    });

    it('does not resurrect the indicator when the captured tab is no longer active', async () => {
      const { activeTab, indicator } = renderServerMarkup({ hidden: true });

      activeTab.removeAttribute('data-active');
      host.style.display = '';

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });
      expect(indicator).toHaveAttribute('hidden');
    });

    it('stops once hydration has revealed the indicator', async () => {
      const { tabsList, indicator } = renderServerMarkup({ hidden: true });

      indicator.removeAttribute('hidden');
      indicator.style.setProperty('--active-tab-width', '55px');
      host.style.display = '';

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });
      expect(getComputedStyle(indicator).getPropertyValue('--active-tab-width')).toBe('55px');

      tabsList.style.width = '500px';
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });
      expect(getComputedStyle(indicator).getPropertyValue('--active-tab-width')).toBe('55px');
    });

    it('keeps observing until the active tab is fully measurable', async () => {
      const { activeTab, indicator } = renderServerMarkup({
        activeTabStyle: 'width: 100px; height: 0; overflow: hidden;',
      });

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });
      expect(indicator).toHaveAttribute('hidden');

      activeTab.style.height = '40px';

      await expect.poll(() => indicator.hasAttribute('hidden')).toBe(false);
    });
  });
});
