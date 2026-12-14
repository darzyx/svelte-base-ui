import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import MenuPopupTransitionHost from '../__fixtures__/MenuPopupTransitionHost.svelte';

const activeTrackers: Array<{ stop(): void }> = [];
const activeTimeouts: Timeout[] = [];

function trackSelector(selector: string) {
  let seen = false;
  let frame: number;

  function sample() {
    if (document.querySelector(selector)) {
      seen = true;
    }
    frame = AnimationFrame.request(sample);
  }
  frame = AnimationFrame.request(sample);

  const tracker = {
    seen: () => seen,
    stop() {
      AnimationFrame.cancel(frame);
    },
  };
  activeTrackers.push(tracker);
  return tracker;
}

function trackStartingStyle(testId: string) {
  return trackSelector(`[data-testid="${testId}"][data-starting-style]`);
}

async function waitMs(ms: number) {
  const timeout = Timeout.create();
  activeTimeouts.push(timeout);
  await new Promise<void>((resolve) => {
    timeout.start(ms, resolve);
  });
}

describe('Menu enter transition (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
  });

  afterEach(() => {
    activeTrackers.splice(0).forEach((tracker) => tracker.stop());
    activeTimeouts.splice(0).forEach((timeout) => timeout.clear());
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  it('plays the enter transition for a submenu that is open when its parent opens', async () => {
    const submenuTracker = trackStartingStyle('submenu-popup');

    render(MenuPopupTransitionHost, {
      props: { scenario: 'enter-transition-submenu', submenuDefaultOpen: true },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    await waitFor(() => {
      expect(submenuTracker.seen()).toBe(true);
    });
  });

  it('plays the enter transition for a controlled-open submenu when its parent opens', async () => {
    const submenuTracker = trackStartingStyle('submenu-popup');

    render(MenuPopupTransitionHost, {
      props: { scenario: 'enter-transition-submenu', submenuOpen: true },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    await waitFor(() => {
      expect(submenuTracker.seen()).toBe(true);
    });
  });

  it('does not play the enter transition for a menu that is open on the first render', async () => {
    const menuTracker = trackStartingStyle('menu-popup');

    render(MenuPopupTransitionHost, {
      props: { scenario: 'enter-transition-basic', defaultOpen: true },
    });

    await waitFor(() => {
      expect(screen.queryByTestId('menu-popup')).not.toBeNull();
    });
    await waitMs(100);
    expect(menuTracker.seen()).toBe(false);
  });

  it('does not play the enter transition for a submenu inside a menu that is open on the first render', async () => {
    const menuTracker = trackStartingStyle('menu-popup');
    const submenuTracker = trackStartingStyle('submenu-popup');

    render(MenuPopupTransitionHost, {
      props: {
        scenario: 'enter-transition-submenu',
        defaultOpen: true,
        submenuDefaultOpen: true,
      },
    });

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    await waitMs(100);
    expect(menuTracker.seen()).toBe(false);
    expect(submenuTracker.seen()).toBe(false);
  });

  it('does not play the enter transition for a submenu when the parent popup is kept mounted', async () => {
    const submenuTracker = trackStartingStyle('submenu-popup');

    render(MenuPopupTransitionHost, {
      props: {
        scenario: 'enter-transition-submenu',
        keepMounted: true,
        submenuDefaultOpen: true,
      },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

    await waitFor(() => {
      expect(screen.getByTestId('menu-popup')).toBeVisible();
    });
    await waitMs(100);
    expect(submenuTracker.seen()).toBe(false);
  });

  it('plays the enter transition for a submenu opened by the user', async () => {
    const submenuTracker = trackStartingStyle('submenu-popup');

    render(MenuPopupTransitionHost, {
      props: {
        scenario: 'enter-transition-submenu',
        defaultOpen: true,
        submenuDefaultOpen: false,
      },
    });

    await userEvent.click(screen.getByRole('menuitem', { name: 'Submenu' }));

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    await waitFor(() => {
      expect(submenuTracker.seen()).toBe(true);
    });
  });

  it('plays the enter transition for a submenu whose parent opened instantly', async () => {
    const submenuTracker = trackStartingStyle('submenu-popup');

    render(MenuPopupTransitionHost, {
      props: { scenario: 'enter-transition-submenu', submenuDefaultOpen: true },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    await waitFor(() => {
      expect(submenuTracker.seen()).toBe(true);
    });
  });

  it('marks an initially open submenu as instant when its parent opened instantly', async () => {
    const submenuInstantTracker = trackSelector(
      '[data-testid="submenu-popup"][data-instant="click"]',
    );

    render(MenuPopupTransitionHost, {
      props: { scenario: 'enter-transition-submenu', submenuDefaultOpen: true },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    expect(screen.getByTestId('menu-popup')).toHaveAttribute('data-instant', 'click');
    await waitFor(() => {
      expect(submenuInstantTracker.seen()).toBe(true);
    });
    await waitFor(() => {
      expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
    });
  });

  it('clears the inherited instant type after the initial open', async () => {
    const { rerender } = render(MenuPopupTransitionHost, {
      props: { scenario: 'enter-transition-submenu', submenuOpen: true },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    await waitFor(() => {
      expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
    });

    await rerender({ scenario: 'enter-transition-submenu', submenuOpen: false });
    await waitFor(
      () => {
        expect(screen.queryByTestId('submenu-popup')).toBeNull();
      },
      { timeout: 3000 },
    );

    await rerender({ scenario: 'enter-transition-submenu', submenuOpen: true });
    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
  });

  it('clears the inherited instant type when a controlled close interrupts the entry', async () => {
    const { rerender } = render(MenuPopupTransitionHost, {
      props: {
        scenario: 'enter-transition-submenu',
        submenuOpen: true,
        withEnterTransitionStyle: true,
      },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });

    await rerender({
      scenario: 'enter-transition-submenu',
      submenuOpen: false,
      withEnterTransitionStyle: true,
    });
    await waitFor(
      () => {
        expect(screen.queryByTestId('submenu-popup')).toBeNull();
      },
      { timeout: 3000 },
    );

    await rerender({
      scenario: 'enter-transition-submenu',
      submenuOpen: true,
      withEnterTransitionStyle: true,
    });
    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
  });

  it('clears the inherited instant type when the popup is not initially rendered', async () => {
    const { rerender } = render(MenuPopupTransitionHost, {
      props: {
        scenario: 'enter-transition-submenu',
        submenuDefaultOpen: true,
        showSubmenuPopup: false,
      },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByTestId('menu-popup')).toHaveAttribute('data-instant', 'click');
    });
    await waitMs(100);

    await rerender({
      scenario: 'enter-transition-submenu',
      submenuDefaultOpen: true,
      showSubmenuPopup: true,
    });
    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
  });

  it('does not mark a closed submenu as instant when it is later opened programmatically', async () => {
    const { rerender } = render(MenuPopupTransitionHost, {
      props: {
        scenario: 'enter-transition-submenu',
        submenuOpen: false,
        submenuDefaultOpen: true,
      },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.queryByTestId('menu-popup')).not.toBeNull();
    });
    expect(screen.getByTestId('menu-popup')).toHaveAttribute('data-instant', 'click');

    await rerender({
      scenario: 'enter-transition-submenu',
      submenuOpen: true,
      submenuDefaultOpen: true,
    });

    await waitFor(() => {
      expect(screen.queryByTestId('submenu-popup')).not.toBeNull();
    });
    expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
  });
});
