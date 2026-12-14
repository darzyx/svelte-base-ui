import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { NavigationMenu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import MenuRegressionHost from '../menu/__fixtures__/MenuRegressionHost.svelte';
import NavMenuDeepHost from './__fixtures__/NavMenuDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<NavigationMenu />', () => {
  describeConformance(NavigationMenu.Root, () => ({
    refInstanceof: HTMLElement,
  }));

  it('wires aria-owns on visually-hidden owner span and restores focus to trigger on Escape', async () => {
    const { container } = render(MenuRegressionHost, { mode: 'nav-menu' });

    const trigger = screen.getByTestId('nav-trigger-docs');
    await fireEvent.click(trigger);

    const popup = screen.getByTestId('nav-popup');
    const viewport = screen.getByTestId('nav-viewport');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-owns')).toBeNull();
    const ownerSpan = container.querySelector(`span[aria-owns="${viewport.id}"]`);
    expect(ownerSpan).not.toBeNull();

    await fireEvent.keyDown(popup, { key: 'Escape' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('dismisses open NavigationMenu when focus moves outside', async () => {
    render(MenuRegressionHost, { mode: 'nav-menu' });

    const trigger = screen.getByTestId('nav-trigger-docs');
    await fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const outside = screen.getByTestId('nav-outside');
    await fireEvent.focusOut(trigger, { relatedTarget: outside });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  describe('deep behavioral parity', () => {
    it('switches content between triggers, sets aria-current="page" on active Link, and honors cancel()', async () => {
      let cancel = true;
      const onValueChange = vi.fn((_v: unknown, details: { cancel: () => void }) => {
        if (cancel) details.cancel();
      });
      render(NavMenuDeepHost, { onValueChange });

      const tDocs = screen.getByTestId('nm-t-docs');
      const tGuides = screen.getByTestId('nm-t-guides');

      // Canceled open stays closed
      await fireEvent.click(tDocs);
      expect(tDocs).toHaveAttribute('aria-expanded', 'false');

      // Open Docs
      cancel = false;
      await fireEvent.click(tDocs);
      await tick();
      expect(tDocs).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('nm-link-intro')).toHaveAttribute('aria-current', 'page');

      // Switch to Guides
      await fireEvent.click(tGuides);
      await tick();
      expect(tDocs).toHaveAttribute('aria-expanded', 'false');
      expect(tGuides).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('nm-link-guide')).toBeTruthy();
    });

    it('opens on hover after configured delay and closes after closeDelay', async () => {
      vi.useFakeTimers();
      try {
        render(NavMenuDeepHost, { delay: 150, closeDelay: 100 });
        const tDocs = screen.getByTestId('nm-t-docs');

        await fireEvent.pointerEnter(tDocs, { pointerType: 'mouse' });
        await vi.advanceTimersByTimeAsync(80);
        expect(tDocs).toHaveAttribute('aria-expanded', 'false');

        await vi.advanceTimersByTimeAsync(100);
        await tick();
        expect(tDocs).toHaveAttribute('aria-expanded', 'true');

        await fireEvent.pointerLeave(tDocs, { pointerType: 'mouse' });
        await vi.advanceTimersByTimeAsync(150);
        await tick();
        expect(tDocs).toHaveAttribute('aria-expanded', 'false');
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
