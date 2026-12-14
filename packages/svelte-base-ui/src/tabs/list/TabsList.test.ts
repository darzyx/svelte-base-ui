import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Tabs } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TabsListUpstreamHost from './__fixtures__/TabsListUpstreamHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

describe('<Tabs.List />', () => {
  describeConformance(Tabs.List, () => ({
    wrapper: Tabs.Root,
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describe('accessibility attributes', () => {
    it('sets the aria-selected attribute on the active tab', async () => {
      render(TabsListUpstreamHost, {
        defaultValue: 1,
        tabs: [
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
          { value: 3, label: 'Tab 3' },
        ],
      });
      await flushMicrotasks();

      const tab1 = screen.getByText('Tab 1');
      const tab2 = screen.getByText('Tab 2');
      const tab3 = screen.getByText('Tab 3');

      expect(tab1).toHaveAttribute('aria-selected', 'true');
      expect(tab2).toHaveAttribute('aria-selected', 'false');
      expect(tab3).toHaveAttribute('aria-selected', 'false');

      tab2.click();
      await tick();

      expect(tab1).toHaveAttribute('aria-selected', 'false');
      expect(tab2).toHaveAttribute('aria-selected', 'true');
      expect(tab3).toHaveAttribute('aria-selected', 'false');

      tab3.click();
      await tick();

      expect(tab1).toHaveAttribute('aria-selected', 'false');
      expect(tab2).toHaveAttribute('aria-selected', 'false');
      expect(tab3).toHaveAttribute('aria-selected', 'true');

      tab1.click();
      await tick();

      expect(tab1).toHaveAttribute('aria-selected', 'true');
      expect(tab2).toHaveAttribute('aria-selected', 'false');
      expect(tab3).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('prop: loopFocus', () => {
    it('does not wrap focus past the first tab when `loopFocus` is false', async () => {
      render(TabsListUpstreamHost, {
        value: 0,
        loopFocus: false,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });
      await flushMicrotasks();

      const [firstTab, , lastTab] = screen.getAllByRole('tab');
      firstTab.focus();

      await fireEvent.keyDown(firstTab, { key: 'ArrowLeft' });
      await flushMicrotasks();

      expect(firstTab).toHaveFocus();
      expect(lastTab).not.toHaveFocus();
    });

    it('does not wrap focus past the last tab when `loopFocus` is false', async () => {
      render(TabsListUpstreamHost, {
        value: 2,
        loopFocus: false,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });
      await flushMicrotasks();

      const [firstTab, , lastTab] = screen.getAllByRole('tab');
      lastTab.focus();

      await fireEvent.keyDown(lastTab, { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(lastTab).toHaveFocus();
      expect(firstTab).not.toHaveFocus();
    });
  });

  describe('keyboard navigation', () => {
    it('moves focus to a tab disabled with the `disabled` prop', async () => {
      render(TabsListUpstreamHost, {
        value: 0,
        tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
      });
      await flushMicrotasks();

      const [firstTab, disabledTab] = screen.getAllByRole('tab');
      firstTab.focus();

      await fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(disabledTab).toHaveFocus();
    });

    it('skips a natively disabled tab in a single keypress', async () => {
      render(TabsListUpstreamHost, {
        value: 0,
        tabs: [{ value: 0 }, { value: 1, nativeDisabled: true }, { value: 2 }],
      });
      await flushMicrotasks();

      const [firstTab, , lastTab] = screen.getAllByRole('tab');
      firstTab.focus();

      await fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(lastTab).toHaveFocus();

      await fireEvent.keyDown(lastTab, { key: 'ArrowLeft' });
      await flushMicrotasks();

      expect(firstTab).toHaveFocus();
    });
  });

  describe('roving focus after tab removal', () => {
    it(
      'moves the tab stop off a hidden successor when the highlighted tab is removed',
      async () => {
        const { rerender } = render(TabsListUpstreamHost, {
          mode: 'remove-middle',
          showMiddleTab: true,
        });
        await flushMicrotasks();

        const selectedTab = screen.getByText('Tab 0');
        selectedTab.focus();
        await fireEvent.keyDown(selectedTab, { key: 'ArrowRight' });
        await flushMicrotasks();

        await rerender({ mode: 'remove-middle', showMiddleTab: false });
        await flushMicrotasks();

        const tabs = screen.getAllByRole('tab', { hidden: true });
        expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
      },
    );

    it('can fall back to a tab that is focusable when disabled', async () => {
      const { rerender } = render(TabsListUpstreamHost, {
        mode: 'remove-selected',
        showSelectedTab: true,
      });
      await flushMicrotasks();

      await rerender({ mode: 'remove-selected', showSelectedTab: false });
      await flushMicrotasks();

      expect(screen.getByText('Tab 0')).toHaveAttribute('tabindex', '0');
      expect(screen.getByText('Tab 1')).toHaveAttribute('tabindex', '-1');
    });

    it('keeps the tab stop on the selected tab when focus is inside the list', async () => {
      const { rerender } = render(TabsListUpstreamHost, {
        mode: 'remove-first',
        showFirstTab: true,
      });
      await flushMicrotasks();

      const selectedTab = screen.getByText('Tab 2');
      selectedTab.focus();

      await rerender({ mode: 'remove-first', showFirstTab: false });
      await flushMicrotasks();

      const [unselectedTab] = screen.getAllByRole('tab');

      expect([unselectedTab.tabIndex, selectedTab.tabIndex]).toEqual([-1, 0]);
    });

    it('keeps tracking a successor through subsequent removals', async () => {
      const { rerender } = render(TabsListUpstreamHost, {
        mode: 'remove-successor',
        showFirstTab: true,
        showSelectedTab: true,
      });
      await flushMicrotasks();

      await rerender({
        mode: 'remove-successor',
        showFirstTab: true,
        showSelectedTab: false,
      });
      await flushMicrotasks();

      expect(screen.getByText('Tab 2')).toHaveAttribute('tabindex', '0');

      await rerender({
        mode: 'remove-successor',
        showFirstTab: false,
        showSelectedTab: false,
      });
      await flushMicrotasks();

      expect(screen.getByText('Tab 2')).toHaveAttribute('tabindex', '0');
      expect(screen.getByText('Tab 3')).toHaveAttribute('tabindex', '-1');
    });
  });

  it('can be named via `aria-label`', async () => {
    render(TabsListUpstreamHost, {
      mode: 'labelled',
      defaultValue: 0,
      ariaLabel: 'string label',
    });

    expect(screen.getByRole('tablist')).toHaveAccessibleName('string label');
  });

  it('can be named via `aria-labelledby`', async () => {
    render(TabsListUpstreamHost, {
      mode: 'labelled',
      defaultValue: 0,
      ariaLabelledBy: 'label-id',
      headingText: 'complex name',
    });

    expect(screen.getByRole('tablist')).toHaveAccessibleName('complex name');
  });
});
