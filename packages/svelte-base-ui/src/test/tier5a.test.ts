import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { renderAndHydrate } from './hydrate.js';
import Tier5AHost from './__fixtures__/Tier5AHost.svelte';

afterEach(() => {
  cleanup();
});

describe('Tier 5A: Menu, Menubar, ContextMenu, NavigationMenu', () => {
  describe('Menu', () => {
    it('opens on click, navigates items with keyboard including disabled, and closes on item press', async () => {
      const onSelect = vi.fn();
      render(Tier5AHost, { mode: 'menu', onSelect });

      const trigger = screen.getByTestId('menu-trigger');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');

      await fireEvent.click(trigger, { detail: 1 });
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      const popup = screen.getByTestId('menu-popup');
      expect(popup.getAttribute('role')).toBe('menu');

      await fireEvent.keyDown(popup, { key: 'ArrowDown' });
      expect(screen.getByTestId('item-copy')).toHaveAttribute('data-highlighted');

      // Disabled menu items remain focusable per WAI-ARIA/upstream Menu
      await fireEvent.keyDown(popup, { key: 'ArrowDown' });
      expect(screen.getByTestId('item-disabled')).toHaveAttribute('data-highlighted');

      await fireEvent.keyDown(popup, { key: 'ArrowDown' });
      expect(screen.getByTestId('item-paste')).toHaveAttribute('data-highlighted');

      await fireEvent.click(screen.getByTestId('item-paste'));
      expect(onSelect).toHaveBeenCalledWith('paste');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('toggles CheckboxItem and selects RadioItem without closing menu by default', async () => {
      render(Tier5AHost, { mode: 'menu' });

      await fireEvent.click(screen.getByTestId('menu-trigger'));

      const checkbox = screen.getByTestId('item-checkbox');
      expect(checkbox.getAttribute('aria-checked')).toBe('false');
      await fireEvent.click(checkbox);
      expect(checkbox.getAttribute('aria-checked')).toBe('true');
      expect(screen.getByTestId('checked-state').textContent).toBe('true');
      expect(screen.getByTestId('checkbox-ind')).toBeTruthy();

      const radioRight = screen.getByTestId('radio-right');
      expect(radioRight.getAttribute('aria-checked')).toBe('false');
      await fireEvent.click(radioRight);
      expect(radioRight.getAttribute('aria-checked')).toBe('true');
      expect(screen.getByTestId('radio-state').textContent).toBe('right');
      // Menu stays open after checkbox/radio item clicks
      expect(screen.getByTestId('menu-popup')).toBeTruthy();
    });

    it('opens nested submenu and closes entire menu tree on submenu item click', async () => {
      const onSelect = vi.fn();
      render(Tier5AHost, { mode: 'menu', onSelect });

      await fireEvent.click(screen.getByTestId('menu-trigger'));
      await fireEvent.click(screen.getByTestId('submenu-trigger'));

      const subPopup = screen.getByTestId('submenu-popup');
      expect(subPopup).toBeTruthy();

      await fireEvent.click(screen.getByTestId('submenu-item'));
      expect(onSelect).toHaveBeenCalledWith('export');
      expect(screen.queryByTestId('submenu-popup')).toBeNull();
      expect(screen.queryByTestId('menu-popup')).toBeNull();
    });

    it('filters items via Menu.FilterProvider, Input, Clear, and Empty', async () => {
      render(Tier5AHost, { mode: 'menu-filter' });

      const input = screen.getByTestId('filter-input') as HTMLInputElement;
      expect(screen.queryByTestId('filter-empty')).toBeNull();

      await fireEvent.input(input, { target: { value: 'ban' } });
      expect(screen.queryByTestId('filter-apple')).toBeNull();
      expect(screen.getByTestId('filter-banana')).toBeTruthy();
      expect(screen.queryByTestId('filter-cherry')).toBeNull();

      await fireEvent.input(input, { target: { value: 'zzz' } });
      expect(screen.getByTestId('filter-empty')).toBeTruthy();

      await fireEvent.click(screen.getByTestId('filter-clear'));
      expect(input.value).toBe('');
      expect(screen.queryByTestId('filter-empty')).toBeNull();
      expect(screen.getByTestId('filter-apple')).toBeTruthy();
    });
  });

  describe('Menubar', () => {
    it('renders role="menubar" and switches active menu via ArrowRight', async () => {
      render(Tier5AHost, { mode: 'menubar' });

      const bar = screen.getByTestId('menubar');
      expect(bar.getAttribute('role')).toBe('menubar');

      const fileTrigger = screen.getByTestId('mb-file');
      const editTrigger = screen.getByTestId('mb-edit');

      await fireEvent.click(fileTrigger);
      expect(screen.getByTestId('mb-file-popup')).toBeTruthy();

      await fireEvent.keyDown(screen.getByTestId('mb-file-popup'), { key: 'ArrowRight' });
      expect(screen.getByTestId('mb-edit-popup')).toBeTruthy();
      expect(editTrigger.getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('ContextMenu', () => {
    it('opens on right click and closes on item press', async () => {
      const onSelect = vi.fn();
      render(Tier5AHost, { mode: 'context-menu', onSelect });

      const trigger = screen.getByTestId('ctx-trigger');
      await fireEvent.contextMenu(trigger, { clientX: 120, clientY: 80 });

      expect(screen.getByTestId('ctx-popup')).toBeTruthy();
      await fireEvent.click(screen.getByTestId('ctx-cut'));
      expect(onSelect).toHaveBeenCalledWith('cut');
      expect(screen.queryByTestId('ctx-popup')).toBeNull();
    });
  });

  describe('NavigationMenu', () => {
    it('opens on trigger click, portals content into viewport, switches items, and closes on closeOnClick link', async () => {
      render(Tier5AHost, { mode: 'navigation-menu' });

      const overviewTrigger = screen.getByTestId('nav-overview');
      const handbookTrigger = screen.getByTestId('nav-handbook');

      await fireEvent.click(overviewTrigger);
      expect(screen.getByTestId('nav-value').textContent).toBe('overview');
      expect(overviewTrigger.getAttribute('aria-expanded')).toBe('true');

      const viewport = screen.getByTestId('nav-viewport');
      const overviewContent = screen.getByTestId('nav-content-overview');
      expect(viewport.contains(overviewContent)).toBe(true);

      await fireEvent.click(handbookTrigger);
      expect(screen.getByTestId('nav-value').textContent).toBe('handbook');
      const handbookContent = screen.getByTestId('nav-content-handbook');
      expect(viewport.contains(handbookContent)).toBe(true);

      // Switch back to overview and click closeOnClick link
      await fireEvent.click(overviewTrigger);
      await fireEvent.click(screen.getByTestId('nav-link-docs'));
      expect(screen.getByTestId('nav-value').textContent).toBe('none');
    });
  });

  it('hydrates all Tier 5A components cleanly from SSR without warnings', async () => {
    for (const mode of ['menu', 'menubar', 'context-menu', 'navigation-menu'] as const) {
      const result = await renderAndHydrate({
        component: Tier5AHost,
        props: { mode },
      });
      result.cleanup();
    }
  });
});
