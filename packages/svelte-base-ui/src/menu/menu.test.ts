import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Menu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describePopupFocusProps } from '../test/popupFocusPropsTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
import { describeViewportConformance } from '../test/viewportConformanceTests.js';
import { describePopupListConformance } from '../test/popupListConformanceTests.js';
import MenuRegressionHost from './__fixtures__/MenuRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Menu />', () => {
  describeConformance(Menu.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Menu.Root,
    isButtonLike: true,
  }));

  it('does not hide outside siblings with aria-hidden on default non-context menu and wires aria-labelledby', async () => {
    render(MenuRegressionHost, { mode: 'menu-basic' });

    const trigger = screen.getByTestId('trigger');
    const outsideAfter = screen.getByTestId('outside-after');

    await fireEvent.click(trigger);

    const popup = screen.getByTestId('popup');
    expect(popup.getAttribute('aria-labelledby')).toBe(trigger.id);
    expect(outsideAfter.getAttribute('aria-hidden')).toBeNull();
  });

  it('supports Menu.GroupLabel inside Menu.RadioGroup and wires aria-labelledby', () => {
    render(MenuRegressionHost, { mode: 'menu-radio-group-label' });

    const group = screen.getByTestId('radio-group');
    const label = screen.getByTestId('radio-group-label');
    expect(group.getAttribute('role')).toBe('group');
    expect(label.id).toBeTruthy();
    expect(group.getAttribute('aria-labelledby')).toBe(label.id);
  });

  it('focuses and highlights Menu.SubmenuTrigger on pointer hover', async () => {
    render(MenuRegressionHost, { mode: 'menu-basic' });
    await fireEvent.click(screen.getByTestId('trigger'));

    const subTrigger = screen.getByTestId('sub-trigger');
    await fireEvent.mouseMove(subTrigger);
    expect(subTrigger).toHaveAttribute('data-highlighted');
    expect(document.activeElement).toBe(subTrigger);
  });

  it('does not overwrite custom aria-label on Menu.Popup with aria-labelledby', async () => {
    render(MenuRegressionHost, { mode: 'menu-basic', popupAriaLabel: 'Custom Actions' });
    await fireEvent.click(screen.getByTestId('trigger'));

    const popup = screen.getByTestId('popup');
    expect(popup.getAttribute('aria-label')).toBe('Custom Actions');
    expect(popup.getAttribute('aria-labelledby')).toBeNull();
  });

  it('supports 200ms press-drag-release activation and closes with cancelOpen when released outside', async () => {
    vi.useFakeTimers();
    try {
      const onSelect = vi.fn();
      const onOpenChange = vi.fn();
      render(MenuRegressionHost, { mode: 'menu-basic', onSelect, onOpenChange });

      const trigger = screen.getByTestId('trigger');
      await fireEvent.mouseDown(trigger, { button: 0 });
      vi.advanceTimersByTime(20);
      await tick();
      const item1 = screen.getByTestId('item-1');

      // Releasing before 200ms must NOT activate the menu item
      await fireEvent.mouseUp(item1, { button: 0 });
      await tick();
      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.getByTestId('popup')).toBeTruthy();

      // Close, then hold >200ms and release on item -> activates once and closes
      await fireEvent.keyDown(document, { key: 'Escape' });
      await tick();
      expect(screen.queryByTestId('popup')).toBeNull();

      await fireEvent.mouseDown(trigger, { button: 0 });
      vi.advanceTimersByTime(250);
      await tick();
      await fireEvent.mouseUp(screen.getByTestId('item-1'), { button: 0 });
      await tick();
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith('item-1');
      expect(screen.queryByTestId('popup')).toBeNull();

      // Hold and release outside trigger & popup -> closes with cancel-open
      onOpenChange.mockClear();
      await fireEvent.mouseDown(trigger, { button: 0 });
      vi.advanceTimersByTime(250);
      await tick();
      await fireEvent.mouseUp(screen.getByTestId('outside-after'), { button: 0 });
      await tick();
      expect(screen.queryByTestId('popup')).toBeNull();
      const closeCall = onOpenChange.mock.calls.find(([open]) => open === false);
      expect(closeCall?.[1]?.reason).toBe('cancel-open');
    } finally {
      vi.useRealTimers();
    }
  });

  it('allows canceling onOpenChange to keep menu closed', async () => {
    const onOpenChange = vi.fn((_open, details) => {
      details.cancel();
    });
    render(MenuRegressionHost, { mode: 'menu-basic', onOpenChange });

    await fireEvent.click(screen.getByTestId('trigger'));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('popup')).toBeNull();
  });

  it('updates highlight cleanly with ArrowDown/ArrowUp without highlighting siblings', async () => {
    render(MenuRegressionHost, { mode: 'menu-basic' });
    await fireEvent.click(screen.getByTestId('trigger'));
    const popup = screen.getByTestId('popup');

    await fireEvent.keyDown(popup, { key: 'ArrowDown' });
    expect(screen.getByTestId('item-1')).toHaveAttribute('data-highlighted');
    expect(screen.getByTestId('item-2')).not.toHaveAttribute('data-highlighted');

    await fireEvent.keyDown(popup, { key: 'ArrowDown' });
    expect(screen.getByTestId('item-1')).not.toHaveAttribute('data-highlighted');
    expect(screen.getByTestId('item-2')).toHaveAttribute('data-highlighted');
  });

  describePopupConformance({
    kind: 'menu',
    triggerMouseAction: 'click',
    expectedPopupRole: 'menu',
  });

  describePopupFocusProps({ kind: 'menu', initialFocus: false });
  describeDetachedTriggersConformance({ kind: 'menu', openInteraction: 'click' });
  describeViewportConformance({ kind: 'menu', openOn: 'click' });
  describePopupListConformance({
    kind: 'menu',
    itemRole: 'menuitem',
    listEnd: 'wrap',
  });
});
