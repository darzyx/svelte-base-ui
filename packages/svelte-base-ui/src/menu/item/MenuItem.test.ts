import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.Item />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describeConformance(Menu.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
    isButtonLike: true,
  }));

  it('calls the onclick handler when clicked', async () => {
    const onItemClick = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'item-basic', defaultOpen: true, onItemClick },
    });

    const item = screen.getByRole('menuitem', { name: 'Item 1' });
    await fireEvent.click(item);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('keeps the menu open when closeOnClick=false', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'item-basic', defaultOpen: true, closeOnClick: false },
    });

    const item = screen.getByRole('menuitem', { name: 'Item 1' });
    await user.click(item);

    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('closes the menu when clicked by default (closeOnClick=true)', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'item-basic', defaultOpen: true },
    });

    const item = screen.getByRole('menuitem', { name: 'Item 1' });
    await user.click(item);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });
  });

  it('does not call onclick when disabled', async () => {
    const onItemClick = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'item-basic', defaultOpen: true, disabled: true, onItemClick },
    });

    const item = screen.getByRole('menuitem', { name: 'Item 1' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAttribute('data-disabled', '');

    await fireEvent.click(item);
    expect(onItemClick).not.toHaveBeenCalled();
  });

  it('keeps disabled items focusable during arrow navigation', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'item-disabled-focusable', onItemClick },
    });

    const item1 = screen.getByRole('menuitem', { name: 'Item 1' });
    const item2 = screen.getByRole('menuitem', { name: 'Item 2' });
    const item3 = screen.getByRole('menuitem', { name: 'Item 3' });

    item1.focus();
    await tick();
    expect(item1).toHaveAttribute('data-highlighted');

    await user.keyboard('{ArrowDown}');
    expect(item2).toHaveFocus();
    expect(item2).toHaveAttribute('data-highlighted');

    await user.keyboard('{Enter}');
    expect(onItemClick).not.toHaveBeenCalled();

    await user.keyboard('{ArrowDown}');
    expect(item3).toHaveFocus();
  });

  it('uses the label prop for typeahead text navigation', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'item-typeahead' },
    });

    const menu = screen.getByRole('menu');
    menu.focus();
    await tick();

    await user.keyboard('c');
    expect(screen.getByRole('menuitem', { name: 'Item 2' })).toHaveFocus();
  });

  it('does not activate an item when pressing Space during typeahead', async () => {
    const onItemClick = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'item-typeahead-space', onItemClick },
    });

    const menu = screen.getByRole('menu');
    menu.focus();
    await tick();

    await fireEvent.keyDown(menu, { key: 's' });
    await fireEvent.keyDown(menu, { key: 'a' });
    await fireEvent.keyDown(menu, { key: 'v' });
    await fireEvent.keyDown(menu, { key: 'e' });
    await fireEvent.keyDown(menu, { key: ' ' });
    await fireEvent.keyDown(menu, { key: 'a' });

    expect(onItemClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menuitem', { name: 'Save As' })).toHaveFocus();
  });

  it('supports rendering as a native button with nativeButton=true', async () => {
    const onItemClick = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'item-native-button', onItemClick },
    });

    const item = screen.getByRole('menuitem', { name: 'Native Item' });
    expect(item.tagName).toBe('BUTTON');
    await fireEvent.click(item);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('throws when rendered outside Menu.Root', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenuPartsHost, { props: { scenario: 'item-outside' } })).toThrow(
        /MenuRootContext|Menu\.Root/,
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('does not close the menu when onclick prevents Base UI handler', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn((event: any) => event.preventBaseUIHandler());
    render(MenuPartsHost, {
      props: { scenario: 'item-basic', onItemClick },
    });

    const trigger = screen.getByRole('button', { name: 'Open' });
    await user.click(trigger);

    const item = screen.getByRole('menuitem', { name: 'Item 1' });
    await user.click(item);

    expect(onItemClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('allows onmousedown to call preventBaseUIHandler', () => {
    render(MenuPartsHost, {
      props: {
        scenario: 'item-basic',
        defaultOpen: true,
        onItemMouseDown: (event: any) => event.preventBaseUIHandler(),
      },
    });

    const item = screen.getByRole('menuitem', { name: 'Item 1' });
    expect(() => fireEvent.mouseDown(item)).not.toThrow();
  });

  it('skips a natively disabled item during keyboard navigation', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'item-natively-disabled-nav' },
    });

    const [firstItem, , lastItem] = screen.getAllByRole('menuitem');
    firstItem.focus();
    await tick();

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(lastItem).toHaveFocus();
    });

    await user.keyboard('{ArrowUp}');
    await waitFor(() => {
      expect(firstItem).toHaveFocus();
    });
  });
});
