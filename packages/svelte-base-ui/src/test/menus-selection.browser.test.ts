import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import MenuDeepHost from '../menu/__fixtures__/MenuDeepHost.svelte';
import ComboboxDeepHost from '../combobox/__fixtures__/ComboboxDeepHost.svelte';
import SelectDeepHost from '../select/__fixtures__/SelectDeepHost.svelte';
import NavMenuDeepHost from '../navigation-menu/__fixtures__/NavMenuDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('Menus & Selection Engines — Real Browser Parity', () => {
  it('Menu navigates into a portaled submenu via keyboard, activates a submenu item, and closes the entire tree', async () => {
    const onSubSelect = vi.fn();
    const screen = await render(MenuDeepHost, { defaultOpen: false, onSubSelect });

    await userEvent.click(screen.getByTestId('m-trigger'));
    await expect.poll(() => document.querySelector('[data-testid="m-popup"]')).not.toBeNull();

    const subTrigger = screen.getByTestId('m-sub-trigger').element() as HTMLElement;
    subTrigger.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => document.querySelector('[data-testid="m-sub-popup"]')).not.toBeNull();

    await userEvent.click(screen.getByTestId('m-sub-1'));
    expect(onSubSelect).toHaveBeenCalledWith('sub-1');
    await expect.poll(() => document.querySelector('[data-testid="m-sub-popup"]')).toBeNull();
    await expect.poll(() => document.querySelector('[data-testid="m-popup"]')).toBeNull();
  });

  it('Combobox multi-select adds items as chips, removes via ChipRemove without closing, and toggles via Trigger', async () => {
    const screen = await render(ComboboxDeepHost, {
      multiple: true,
      defaultValue: ['Apple'],
    });

    await userEvent.click(screen.getByTestId('cb-trigger'));
    await expect.poll(() => document.querySelector('[data-testid="cb-popup"]')).not.toBeNull();

    await userEvent.click(screen.getByTestId('cb-opt-Cherry'));
    await expect.poll(() => document.querySelector('[data-testid="cb-chip-Cherry"]')).not.toBeNull();
    // Popup stays open in multiple mode
    expect(document.querySelector('[data-testid="cb-popup"]')).not.toBeNull();

    await userEvent.click(screen.getByTestId('cb-chip-rm-Apple'));
    await expect.poll(() => document.querySelector('[data-testid="cb-chip-Apple"]')).toBeNull();
    expect(document.querySelector('[data-testid="cb-chip-Cherry"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="cb-popup"]')).not.toBeNull();

    // Clicking trigger closes popup cleanly without bouncing
    await userEvent.click(screen.getByTestId('cb-trigger'));
    await expect.poll(() => document.querySelector('[data-testid="cb-popup"]')).toBeNull();
  });

  it('Select opens with alignItemWithTrigger (data-side="none") when away from viewport edges and commits selection cleanly', async () => {
    const screen = await render(SelectDeepHost, {
      defaultValue: 'lemon',
      triggerStyle: 'margin: 140px;',
    });

    await userEvent.click(screen.getByTestId('sel-trigger'));
    await expect.poll(() => document.querySelector('[data-testid="sel-popup"]')).not.toBeNull();

    const pos = document.querySelector('[data-testid="sel-pos"]') as HTMLElement;
    expect(pos.getAttribute('data-side')).toBe('none');

    await userEvent.click(screen.getByTestId('sel-mango'));
    await expect.poll(() => document.querySelector('[data-testid="sel-popup"]')).toBeNull();
    expect(screen.getByTestId('sel-value').element().textContent).toBe('Mango');
  });

  it('NavigationMenu switches panels and resets --popup-width back to auto after layout settles', async () => {
    const screen = await render(NavMenuDeepHost, { delay: 0, closeDelay: 0 });

    await userEvent.click(screen.getByTestId('nm-t-docs'));
    await expect.poll(() => document.querySelector('[data-testid="nm-popup"]')).not.toBeNull();

    await userEvent.click(screen.getByTestId('nm-t-guides'));
    await expect.poll(() => document.querySelector('[data-testid="nm-link-guide"]')).not.toBeNull();

    const popup = document.querySelector('[data-testid="nm-popup"]') as HTMLElement;
    await expect
      .poll(() => popup.style.getPropertyValue('--popup-width'))
      .toBe('auto');
  });
});
