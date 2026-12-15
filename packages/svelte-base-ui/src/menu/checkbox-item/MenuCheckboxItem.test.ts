import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.CheckboxItem />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.CheckboxItem, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
    isButtonLike: true,
  }));

  it('perfoms a toggle on click (uncontrolled)', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'checkbox-item', defaultOpen: true } });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    expect(item).toHaveAttribute('aria-checked', 'false');
    expect(item).toHaveAttribute('data-unchecked', '');
    expect(item).not.toHaveAttribute('data-checked');

    await user.click(item);
    expect(item).toHaveAttribute('aria-checked', 'true');
    expect(item).toHaveAttribute('data-checked', '');
    expect(item).not.toHaveAttribute('data-unchecked');

    await user.click(item);
    expect(item).toHaveAttribute('aria-checked', 'false');
  });

  it('keeps the state when closed and reopened', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'checkbox-item-keep-mounted' } });

    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();
    await tick();

    await user.keyboard('{Enter}');
    const item = await screen.findByRole('menuitemcheckbox');
    await user.click(item);

    await user.click(trigger);
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });

    await user.click(trigger);
    const itemAfterReopen = await screen.findByRole('menuitemcheckbox');
    expect(itemAfterReopen).toHaveAttribute('aria-checked', 'true');
    expect(itemAfterReopen).toHaveAttribute('data-checked', '');
  });

  it('respects defaultChecked', () => {
    render(MenuPartsHost, {
      props: { scenario: 'checkbox-item', defaultOpen: true, defaultChecked: true },
    });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    expect(item).toHaveAttribute('aria-checked', 'true');
    expect(item).toHaveAttribute('data-checked', '');
  });

  it('supports controlled checked state and onCheckedChange', async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(MenuPartsHost, {
      props: { scenario: 'checkbox-item', defaultOpen: true, checked: false, onCheckedChange },
    });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    expect(item).toHaveAttribute('aria-checked', 'false');

    await fireEvent.click(item);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    expect(onCheckedChange.mock.calls[0]?.[1]?.reason).toBe('item-press');

    await rerender({
      scenario: 'checkbox-item',
      defaultOpen: true,
      checked: true,
      onCheckedChange,
    });
    expect(item).toHaveAttribute('aria-checked', 'true');
  });

  it('cancels state change when eventDetails.cancel() is called', async () => {
    const onCheckedChange = vi.fn((_next, details) => {
      details.cancel();
    });
    render(MenuPartsHost, {
      props: {
        scenario: 'checkbox-item',
        defaultOpen: true,
        defaultChecked: false,
        onCheckedChange,
      },
    });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    await fireEvent.click(item);

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(item).toHaveAttribute('aria-checked', 'false');
  });

  it('keeps the menu open by default when clicked', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'checkbox-item', defaultOpen: true } });

    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Item 1' }));
    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('closes the menu when closeOnClick=true', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'checkbox-item', defaultOpen: true, closeOnClick: true },
    });

    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Item 1' }));
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });
  });

  it('does not toggle when disabled', async () => {
    const onCheckedChange = vi.fn();
    render(MenuPartsHost, {
      props: {
        scenario: 'checkbox-item',
        defaultOpen: true,
        disabled: true,
        onCheckedChange,
      },
    });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAttribute('data-disabled', '');

    await fireEvent.click(item);
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(item).toHaveAttribute('aria-checked', 'false');
  });

  it('toggles when pressing Space', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'checkbox-item', defaultOpen: true } });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    item.focus();
    await tick();

    await user.keyboard(' ');
    expect(item).toHaveAttribute('aria-checked', 'true');
  });

  it('toggles when pressing Enter', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'checkbox-item', defaultOpen: true } });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    item.focus();
    await tick();

    await user.keyboard('{Enter}');
    expect(item).toHaveAttribute('aria-checked', 'true');
  });

  it('supports custom label for typeahead navigation', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'checkbox-item', defaultOpen: true, itemLabel: 'Zebra' },
    });

    const menu = screen.getByRole('menu');
    menu.focus();
    await tick();

    await user.keyboard('z');
    expect(screen.getByRole('menuitemcheckbox', { name: 'Item 1' })).toHaveFocus();
  });
});
