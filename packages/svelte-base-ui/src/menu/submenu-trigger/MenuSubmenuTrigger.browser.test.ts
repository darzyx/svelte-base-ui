import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import { tick } from 'svelte';
import MenuSubmenuTriggerHost from '../__fixtures__/MenuSubmenuTriggerHost.svelte';

async function waitForAnimationFrame() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('<Menu.SubmenuTrigger /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(async () => {
    await waitForAnimationFrame();
    cleanup();
  });

  it.each(['Enter', ' '])('keeps a hover-opened submenu open when pressing %s', async (key) => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'basic' } });

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const trigger = await screen.findByRole('menuitem', { name: 'More' });
    await userEvent.hover(trigger);
    await screen.findByTestId('submenu');
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });

    await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);
    await waitForAnimationFrame();

    expect(screen.getByTestId('submenu')).not.toBeNull();
    expect(screen.getByTestId('parent-menu')).not.toBeNull();
  });

  it('closes a touch-opened submenu on a second tap', async () => {
    render(MenuSubmenuTriggerHost, { props: { scenario: 'default-open' } });

    const trigger = screen.getByRole('menuitem', { name: 'More' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch', button: 0, buttons: 1 });
    fireEvent.mouseDown(trigger, { button: 0 });
    fireEvent.click(trigger, { detail: 1 });
    await screen.findByTestId('submenu');
    await waitForAnimationFrame();

    fireEvent.pointerDown(trigger, { pointerType: 'touch', button: 0, buttons: 1 });
    fireEvent.mouseDown(trigger, { button: 0 });
    fireEvent.click(trigger, { detail: 1 });

    await waitFor(() => {
      expect(screen.queryByTestId('submenu')).toBeNull();
    });
    expect(screen.getByTestId('parent-menu')).not.toBeNull();
  });

  it('closes a submenu when its focus guard is in a shadow-root portal', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const shadowRoot = host.attachShadow({ mode: 'open' });

    try {
      render(MenuSubmenuTriggerHost, {
        props: { scenario: 'basic', shadowContainer: shadowRoot },
      });

      const rootTrigger = screen.getByRole('button', { name: 'Actions' });
      rootTrigger.focus();
      await userEvent.keyboard('{Enter}');
      const trigger = await screen.findByRole('menuitem', { name: 'More' });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });

      await userEvent.keyboard('{ArrowRight}');
      await waitFor(() => {
        expect(shadowRoot.activeElement?.textContent).toBe('Alpha');
      });

      const submenu = shadowRoot.querySelector<HTMLElement>('[data-testid="submenu"]');
      const guard = submenu?.parentElement?.querySelector<HTMLElement>(
        '[data-base-ui-focus-guard][data-type="inside"]',
      );
      expect(guard).toBeTruthy();

      const item = shadowRoot.querySelector<HTMLElement>('[role="menuitem"]');
      trigger.focus();
      await tick();
      expect(shadowRoot.querySelector('[data-testid="submenu"]')).not.toBeNull();

      item?.focus();
      await tick();
      guard?.focus();

      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
      await waitFor(() => {
        expect(shadowRoot.querySelector('[data-testid="submenu"]')).toBeNull();
      });
      expect(screen.getByTestId('parent-menu')).not.toBeNull();

      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Play Next' })).toHaveFocus();
      });
    } finally {
      host.remove();
    }
  });
});
