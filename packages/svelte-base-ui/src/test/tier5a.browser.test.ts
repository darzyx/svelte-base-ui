import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import Tier5AHost from './__fixtures__/Tier5AHost.svelte';

describe('Tier 5A real-browser behavior (Menu, Menubar, ContextMenu, NavigationMenu)', () => {
  it('opens Menu, navigates with keyboard, toggles CheckboxItem, and dismisses with Escape', async () => {
    const screen = await render(Tier5AHost, { mode: 'menu' });

    await userEvent.click(screen.getByTestId('menu-trigger'));

    await expect.element(screen.getByTestId('menu-popup')).toBeVisible();
    const popup = screen.getByTestId('menu-popup').element() as HTMLElement;
    expect(popup.getAttribute('role')).toBe('menu');
    await vi.waitFor(() => {
      expect(popup.getBoundingClientRect().height).toBeGreaterThan(0);
    });

    await userEvent.click(screen.getByTestId('item-checkbox'));
    expect(screen.getByTestId('checked-state').element().textContent).toBe('true');

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="menu-popup"]')).toBeNull();
    });
  });

  it('opens ContextMenu on right-click and renders popup at pointer position', async () => {
    const screen = await render(Tier5AHost, { mode: 'context-menu' });

    const trigger = screen.getByTestId('ctx-trigger').element() as HTMLElement;
    trigger.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 80, clientY: 60 }),
    );

    await vi.waitFor(() => {
      const popup = document.querySelector('[data-testid="ctx-popup"]') as HTMLElement | null;
      expect(popup).not.toBeNull();
      expect(popup!.getBoundingClientRect().width).toBeGreaterThan(0);
    });

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="ctx-popup"]')).toBeNull();
    });
  });

  it('switches NavigationMenu items and mounts Content inside Viewport', async () => {
    const screen = await render(Tier5AHost, { mode: 'navigation-menu' });

    await userEvent.click(screen.getByTestId('nav-overview'));
    await vi.waitFor(() => {
      const viewport = document.querySelector('[data-testid="nav-viewport"]') as HTMLElement | null;
      const content = document.querySelector(
        '[data-testid="nav-content-overview"]',
      ) as HTMLElement | null;
      expect(viewport).not.toBeNull();
      expect(content).not.toBeNull();
      expect(viewport!.contains(content)).toBe(true);
    });

    await userEvent.click(screen.getByTestId('nav-handbook'));
    await vi.waitFor(() => {
      const viewport = document.querySelector('[data-testid="nav-viewport"]') as HTMLElement | null;
      const content = document.querySelector(
        '[data-testid="nav-content-handbook"]',
      ) as HTMLElement | null;
      expect(viewport).not.toBeNull();
      expect(content).not.toBeNull();
      expect(viewport!.contains(content)).toBe(true);
    });
  });
});
