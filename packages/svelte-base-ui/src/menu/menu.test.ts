import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Menu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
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

  it('supports press-drag-release activation (mousedown on trigger, mouseup on item)', async () => {
    const onSelect = vi.fn();
    render(MenuRegressionHost, { mode: 'menu-basic', onSelect });

    const trigger = screen.getByTestId('trigger');
    await fireEvent.mouseDown(trigger, { button: 0 });

    const item1 = await vi.waitFor(() => screen.getByTestId('item-1'));
    await fireEvent.mouseUp(item1);

    expect(onSelect).toHaveBeenCalledWith('item-1');
    expect(screen.queryByTestId('popup')).toBeNull();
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
});
