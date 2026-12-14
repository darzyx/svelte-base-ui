import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.RadioItem />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.RadioItem, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'radio-group' },
    componentProps: { value: 'a' },
    skipHydration: true,
    isButtonLike: true,
  }));

  it('selects an item on click (uncontrolled)', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'radio-group-basic' } });

    const item1 = screen.getByRole('menuitemradio', { name: 'Item 1' });
    const item2 = screen.getByRole('menuitemradio', { name: 'Item 2' });
    expect(item1).toHaveAttribute('aria-checked', 'false');
    expect(item1).toHaveAttribute('data-unchecked', '');

    await user.click(item1);
    expect(item1).toHaveAttribute('aria-checked', 'true');
    expect(item1).toHaveAttribute('data-checked', '');
    expect(item2).toHaveAttribute('aria-checked', 'false');

    await user.click(item2);
    expect(item1).toHaveAttribute('aria-checked', 'false');
    expect(item2).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps the state when closed and reopened', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'radio-item-keep-mounted' } });

    const trigger = screen.getByRole('button', { name: 'Open' });
    await user.click(trigger);

    const item = await screen.findByRole('menuitemradio');
    await user.click(item);

    await user.click(trigger);
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });

    await user.click(trigger);
    const itemAfterReopen = await screen.findByRole('menuitemradio');
    expect(itemAfterReopen).toHaveAttribute('aria-checked', 'true');
    expect(itemAfterReopen).toHaveAttribute('data-checked', '');
  });

  it('respects defaultValue on Menu.RadioGroup', () => {
    render(MenuPartsHost, {
      props: { scenario: 'radio-group-basic', defaultRadioValue: '2' },
    });

    expect(screen.getByRole('menuitemradio', { name: 'Item 1' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('menuitemradio', { name: 'Item 2' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('supports controlled value and onValueChange', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(MenuPartsHost, {
      props: { scenario: 'radio-group-basic', radioValue: '1', onValueChange },
    });

    const item1 = screen.getByRole('menuitemradio', { name: 'Item 1' });
    const item2 = screen.getByRole('menuitemradio', { name: 'Item 2' });
    expect(item1).toHaveAttribute('aria-checked', 'true');
    expect(item2).toHaveAttribute('aria-checked', 'false');

    await fireEvent.click(item2);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe('2');
    expect(onValueChange.mock.calls[0]?.[1]?.reason).toBe('item-press');

    await rerender({ scenario: 'radio-group-basic', radioValue: '2', onValueChange });
    expect(item2).toHaveAttribute('aria-checked', 'true');
  });

  it('cancels selection when eventDetails.cancel() is called', async () => {
    const onValueChange = vi.fn((_next, details) => {
      details.cancel();
    });
    render(MenuPartsHost, {
      props: { scenario: 'radio-group-basic', defaultRadioValue: '1', onValueChange },
    });

    await fireEvent.click(screen.getByRole('menuitemradio', { name: 'Item 2' }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('menuitemradio', { name: 'Item 1' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: 'Item 2' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('keeps the menu open by default when clicked', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'radio-item-trigger', defaultOpen: true } });

    await user.click(screen.getByRole('menuitemradio', { name: 'Item 1' }));
    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('closes the menu when closeOnClick=true', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, {
      props: { scenario: 'radio-item-trigger', defaultOpen: true, closeOnClick: true },
    });

    await user.click(screen.getByRole('menuitemradio', { name: 'Item 1' }));
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });
  });

  it('does not select when item is disabled', async () => {
    const onValueChange = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'radio-group-basic', disabled: true, onValueChange },
    });

    const item1 = screen.getByRole('menuitemradio', { name: 'Item 1' });
    expect(item1).toHaveAttribute('aria-disabled', 'true');
    expect(item1).toHaveAttribute('data-disabled', '');

    await fireEvent.click(item1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('does not select when parent RadioGroup is disabled', async () => {
    const onValueChange = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'radio-group-basic', groupDisabled: true, onValueChange },
    });

    const item1 = screen.getByRole('menuitemradio', { name: 'Item 1' });
    const item2 = screen.getByRole('menuitemradio', { name: 'Item 2' });
    expect(item1).toHaveAttribute('aria-disabled', 'true');
    expect(item2).toHaveAttribute('aria-disabled', 'true');

    await fireEvent.click(item2);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('selects when pressing Space', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'radio-group-basic' } });

    const item1 = screen.getByRole('menuitemradio', { name: 'Item 1' });
    item1.focus();
    await tick();

    await user.keyboard(' ');
    expect(item1).toHaveAttribute('aria-checked', 'true');
  });

  it('selects when pressing Enter', async () => {
    const user = userEvent.setup();
    render(MenuPartsHost, { props: { scenario: 'radio-group-basic' } });

    const item1 = screen.getByRole('menuitemradio', { name: 'Item 1' });
    item1.focus();
    await tick();

    await user.keyboard('{Enter}');
    expect(item1).toHaveAttribute('aria-checked', 'true');
  });
});
