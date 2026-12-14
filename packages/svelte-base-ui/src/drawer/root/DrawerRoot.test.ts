import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Drawer } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { clearLoggedMessages } from '../../utils/log.js';
import type {
  DrawerRootChangeEventDetails,
  DrawerSnapPoint,
  DrawerSnapPointChangeEventDetails,
} from '../types.js';
import DrawerRootUpstreamHost from './__fixtures__/DrawerRootUpstreamHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: { ...actual.platform.os, android: true },
    },
  };
});

describe('<Drawer.Root />', () => {
  it('exposes the attributes rendered by borrowed trigger and close parts', async () => {
    render(DrawerRootUpstreamHost, { mode: 'borrowed-attrs' });

    const disabledTrigger = screen.getByRole('button', { name: 'Disabled' });
    expect(disabledTrigger).toHaveAttribute('data-disabled');

    const closeButton = screen.getByRole('button', { name: 'Close' });
    expect(closeButton).toHaveAttribute('data-disabled');

    const trigger = screen.getByRole('button', { name: 'Open' });
    await fireEvent.click(trigger);
    await tick();
    expect(trigger).toHaveAttribute('data-popup-open');
  });

  it('supports detached triggers with handles', async () => {
    const handle = Drawer.createHandle<number>();

    render(DrawerRootUpstreamHost, { mode: 'detached-triggers', handle });

    expect(screen.queryByTestId('payload')).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Trigger 1' }));
    await tick();
    expect(screen.getByTestId('payload').textContent).toBe('1');

    await fireEvent.click(screen.getByText('Close'));
    await tick();
    expect(screen.queryByTestId('payload')).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Trigger 2' }));
    await tick();
    expect(screen.getByTestId('payload').textContent).toBe('2');
  });

  it('does not re-render inactive detached triggers when the popup opens and closes', async () => {
    const handle = Drawer.createHandle();
    const bystander = { renders: 0 };

    render(DrawerRootUpstreamHost, { mode: 'bystander-rerender', handle, bystander });

    const trigger = screen.getByRole('button', { name: 'Trigger 1' });

    async function openAndClose() {
      await fireEvent.click(trigger);
      await tick();
      expect(await screen.findByTestId('popup')).not.toBe(null);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      await tick();
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }

    bystander.renders = 0;
    await openAndClose();
    await openAndClose();
    expect(bystander.renders).toBe(0);
  });

  it('supports imperative actions with handles', async () => {
    const handle = Drawer.createHandle<number>();

    render(DrawerRootUpstreamHost, { mode: 'imperative-handle', handle });

    const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
    const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
    expect(screen.queryByRole('dialog')).toBe(null);

    handle.open('trigger-2');
    await tick();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBe(null);
    });

    expect(screen.getByTestId('content').textContent).toBe('2');
    expect(trigger2).toHaveAttribute('aria-expanded', 'true');
    expect(trigger2.getAttribute('aria-controls')).toBe(
      screen.getByRole('dialog').getAttribute('id'),
    );
    expect(trigger1).toHaveAttribute('aria-expanded', 'false');

    handle.close();
    await tick();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBe(null);
    });
    expect(trigger2).toHaveAttribute('aria-expanded', 'false');

    handle.openWithPayload(8);
    await tick();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBe(null);
    });
    expect(screen.getByTestId('content').textContent).toBe('8');
    expect(trigger1).toHaveAttribute('aria-expanded', 'false');
    expect(trigger2).toHaveAttribute('aria-expanded', 'false');
  });

  it('attaches fresh root state when a handle-backed root remounts', async () => {
    const handle = Drawer.createHandle<number>();

    render(DrawerRootUpstreamHost, { mode: 'handle-remount', handle });
    const trigger = screen.getByRole('button', { name: 'Trigger' });

    expect(screen.getByTestId('payload').textContent).toBe('No payload');

    await fireEvent.click(trigger);
    await tick();
    await waitFor(() => {
      expect(screen.getByText('Drawer content')).toBeVisible();
    });
    expect(screen.getByTestId('payload').textContent).toBe('1');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger.getAttribute('aria-controls')).toBe(
      screen.getByRole('dialog').getAttribute('id'),
    );

    await fireEvent.click(screen.getByRole('button', { name: 'Unmount root' }));
    await tick();
    expect(handle.isOpen).toBe(false);
    expect(screen.queryByText('Drawer content')).toBe(null);

    clearLoggedMessages();
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    handle.openWithPayload(8);
    handle.open('trigger');
    handle.close();
    const detachedWarnings = consoleWarn.mock.calls.filter(
      ([message]) =>
        typeof message === 'string' && message.includes('no root using this handle is mounted'),
    );
    consoleWarn.mockRestore();
    clearLoggedMessages();

    expect(handle.isOpen).toBe(false);
    expect(detachedWarnings.length).toBeGreaterThanOrEqual(1);

    await fireEvent.click(screen.getByRole('button', { name: 'Remount root' }));
    await tick();
    expect(screen.getByTestId('payload').textContent).toBe('No payload');
    expect(screen.queryByText('Drawer content')).toBe(null);
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
    expect(trigger).not.toHaveAttribute('aria-controls');

    await fireEvent.click(trigger);
    await tick();
    await waitFor(() => {
      expect(screen.getByText('Drawer content')).toBeVisible();
    });
    expect(screen.getByTestId('payload').textContent).toBe('1');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger.getAttribute('aria-controls')).toBe(
      screen.getByRole('dialog').getAttribute('id'),
    );
  });

  it('synchronizes trigger aria-controls with the popup id', async () => {
    render(DrawerRootUpstreamHost, { mode: 'aria-controls' });

    const trigger = screen.getByRole('button', { name: 'Open' });
    await fireEvent.click(trigger);
    await tick();

    await waitFor(() => {
      expect(screen.getByRole('dialog')).not.toBe(null);
    });

    const popup = screen.getByTestId('popup');
    expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));
  });

  it('resets the active snap point when closing', async () => {
    render(DrawerRootUpstreamHost, { mode: 'snap-reset' });

    const closeButton = screen.getByTestId('close');
    await fireEvent.click(closeButton);
    await tick();

    expect(screen.getByTestId('active-snap').textContent).toBe('100px');
  });

  it('resets to the default snap point when provided', async () => {
    render(DrawerRootUpstreamHost, { mode: 'default-snap-reset' });

    expect(screen.getByTestId('active-snap').textContent).toBe('300px');

    const closeButton = screen.getByTestId('close');
    await fireEvent.click(closeButton);
    await tick();

    expect(screen.getByTestId('active-snap').textContent).toBe('300px');
  });

  it('provides event details when snap point changes', async () => {
    const handleSnapPointChange = vi.fn();
    render(DrawerRootUpstreamHost, {
      mode: 'snap-details',
      onSnapPointChange: handleSnapPointChange,
    });

    const closeButton = screen.getByTestId('close');
    await fireEvent.click(closeButton);
    await tick();

    expect(handleSnapPointChange).toHaveBeenCalled();
    const [, eventDetails] = handleSnapPointChange.mock.calls[0]!;
    expect(eventDetails.reason).toBe(REASONS.closePress);
  });

  it('does not reset snap point when a close is canceled', async () => {
    render(DrawerRootUpstreamHost, { mode: 'canceled-close-snap' });

    expect(screen.getByTestId('active-snap').textContent).toBe('1');

    await fireEvent.click(screen.getByTestId('close'));
    await tick();

    expect(screen.getByTestId('active-snap').textContent).toBe('1');
  });

  it('honors canceled snap point changes and falls back from invalid uncontrolled values', async () => {
    const handleSnapPointChange = vi.fn(
      (nextSnapPoint: DrawerSnapPoint | null, eventDetails: DrawerSnapPointChangeEventDetails) => {
        if (nextSnapPoint === '100px') {
          eventDetails.cancel();
        }
      },
    );

    render(DrawerRootUpstreamHost, {
      mode: 'canceled-snap-change',
      onSnapPointChange: handleSnapPointChange,
    });

    expect(screen.getByTestId('context-active-snap-point').textContent).toBe('300px');

    await fireEvent.click(screen.getByRole('button', { name: 'Set canceled snap point' }));
    await tick();
    expect(screen.getByTestId('context-active-snap-point').textContent).toBe('300px');

    await fireEvent.click(screen.getByRole('button', { name: 'Set invalid snap point' }));
    await tick();
    expect(screen.getByTestId('context-active-snap-point').textContent).toBe('300px');
    expect(handleSnapPointChange).toHaveBeenLastCalledWith(
      999,
      expect.objectContaining({ reason: REASONS.none }),
    );
  });

  it('normalizes invalid nested swipe progress without notifying for duplicate values', async () => {
    const handleProgressChange = vi.fn();
    render(DrawerRootUpstreamHost, {
      mode: 'nested-progress',
      onProgressChange: handleProgressChange,
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Set nested progress' }));
    await tick();
    expect(screen.getByTestId('nested-swipe-progress').textContent).toBe('0.5');
    expect(handleProgressChange).toHaveBeenCalledTimes(1);

    handleProgressChange.mockClear();

    await fireEvent.click(screen.getByRole('button', { name: 'Set nested progress' }));
    await tick();
    expect(screen.getByTestId('nested-swipe-progress').textContent).toBe('0.5');
    expect(handleProgressChange).not.toHaveBeenCalled();

    await fireEvent.click(screen.getByRole('button', { name: 'Set invalid nested progress' }));
    await tick();
    expect(screen.getByTestId('nested-swipe-progress').textContent).toBe('0');
    expect(handleProgressChange).toHaveBeenCalledTimes(1);
  });

  it('throws a descriptive error when the root context is missing', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(DrawerRootUpstreamHost, { mode: 'missing-context' })).toThrow(
        'Base UI: DrawerRootContext is missing. Drawer parts must be placed within <Drawer.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it.each([
    {
      label: 'a controlled drawer',
      rootOpen: true as boolean | undefined,
      rootDefaultOpen: undefined as boolean | undefined,
    },
    {
      label: 'a default-open drawer',
      rootOpen: undefined as boolean | undefined,
      rootDefaultOpen: true as boolean | undefined,
    },
  ])(
    'reports and unregisters $label before passive effects',
    async ({ rootOpen, rootDefaultOpen }) => {
      let mountPassiveEffectFlushed = false;
      let teardownPassiveEffectFlushed = false;
      let mountedBeforePassiveEffect: boolean | null = null;
      let unmountedBeforePassiveEffect: boolean | null = null;
      let phase: 'mount' | 'teardown' = 'mount';

      const props = {
        mode: 'provider-phase' as const,
        showDrawer: true,
        rootOpen,
        rootDefaultOpen,
        onMountSetOpen() {
          if (mountedBeforePassiveEffect === null) {
            mountedBeforePassiveEffect = !mountPassiveEffectFlushed;
          }
        },
        onTeardownRemove() {
          if (phase === 'teardown' && unmountedBeforePassiveEffect === null) {
            unmountedBeforePassiveEffect = !teardownPassiveEffectFlushed;
          }
        },
        onMountPassive() {
          mountPassiveEffectFlushed = true;
        },
        onTeardownPassive() {
          if (phase === 'teardown') {
            teardownPassiveEffectFlushed = true;
          }
        },
      };

      const { rerender } = render(DrawerRootUpstreamHost, props);
      await tick();

      expect(mountedBeforePassiveEffect).toBe(true);
      expect(screen.getByTestId('background')).toHaveAttribute('data-active', '');

      phase = 'teardown';
      await rerender({ ...props, showDrawer: false });
      await tick();

      expect(unmountedBeforePassiveEffect).toBe(true);
      expect(screen.getByTestId('background')).toHaveAttribute('data-inactive', '');
    },
  );

  describe('CloseWatcher', () => {
    class CloseWatcherStub extends EventTarget {
      static instances: CloseWatcherStub[] = [];
      active = true;

      constructor() {
        super();
        CloseWatcherStub.instances.push(this);
      }

      destroy() {
        this.active = false;
      }

      requestClose(cancelable: boolean) {
        if (!this.active) {
          return;
        }

        const cancelEvent = new Event('cancel', { cancelable });
        this.dispatchEvent(cancelEvent);
        if (cancelEvent.defaultPrevented) {
          return;
        }

        this.destroy();
        this.dispatchEvent(new Event('close'));
      }
    }

    const win = window as Window & { CloseWatcher?: unknown | undefined };
    const originalCloseWatcher = win.CloseWatcher;

    beforeEach(() => {
      CloseWatcherStub.instances = [];
      win.CloseWatcher = CloseWatcherStub;
    });

    afterEach(() => {
      win.CloseWatcher = originalCloseWatcher;
    });

    function currentWatcher() {
      return CloseWatcherStub.instances[CloseWatcherStub.instances.length - 1]!;
    }

    async function requestClose(cancelable = true) {
      currentWatcher().requestClose(cancelable);
      await tick();
    }

    it('closes when the watcher requests a close', async () => {
      const handleOpenChange = vi.fn();
      render(DrawerRootUpstreamHost, { mode: 'close-watcher', onOpenChange: handleOpenChange });
      await tick();

      await requestClose();

      expect(handleOpenChange).toHaveBeenCalledTimes(1);
      expect(handleOpenChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({ reason: REASONS.closeWatcher }),
      );
      expect(screen.queryByRole('dialog')).toBe(null);
      expect(currentWatcher().active).toBe(false);
    });

    it('keeps the same watcher active when a cancelable close request is canceled', async () => {
      let shouldCancel = true;
      const handleOpenChange = vi.fn((_open: boolean, details: DrawerRootChangeEventDetails) => {
        if (shouldCancel) {
          details.cancel();
        }
      });
      render(DrawerRootUpstreamHost, { mode: 'close-watcher', onOpenChange: handleOpenChange });
      await tick();

      const watcher = currentWatcher();
      const instanceCount = CloseWatcherStub.instances.length;

      await requestClose();

      expect(handleOpenChange).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(CloseWatcherStub.instances).toHaveLength(instanceCount);
      expect(watcher.active).toBe(true);

      shouldCancel = false;
      await requestClose();

      expect(handleOpenChange).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole('dialog')).toBe(null);
      expect(watcher.active).toBe(false);
    });

    it('closes on a close request that cannot be prevented even if onOpenChange cancels it', async () => {
      const handleOpenChange = vi.fn((_open: boolean, details: DrawerRootChangeEventDetails) => {
        details.cancel();
      });
      render(DrawerRootUpstreamHost, { mode: 'close-watcher', onOpenChange: handleOpenChange });
      await tick();

      await requestClose(false);

      expect(handleOpenChange).toHaveBeenCalledTimes(1);
      const details = handleOpenChange.mock.calls[0]![1];
      expect(details.event.cancelable).toBe(false);
      expect(details.isCanceled).toBe(false);
      expect(screen.queryByRole('dialog')).toBe(null);
      expect(currentWatcher().active).toBe(false);
    });

    it.each([false, true])(
      'steps through content on back presses until one cannot be prevented (controlled: %s)',
      async (controlled) => {
        render(DrawerRootUpstreamHost, { mode: 'close-watcher-stepped', controlled });
        await tick();

        const watcher = currentWatcher();
        const instanceCount = CloseWatcherStub.instances.length;

        await requestClose();
        expect(screen.getByRole('dialog')).toHaveTextContent('step 1');
        expect(CloseWatcherStub.instances).toHaveLength(instanceCount);
        expect(watcher.active).toBe(true);

        await requestClose(false);
        expect(screen.queryByRole('dialog')).toBe(null);
        expect(watcher.active).toBe(false);
      },
    );

    it('destroys the watcher on unmount', async () => {
      const handleOpenChange = vi.fn((_open: boolean, details: DrawerRootChangeEventDetails) => {
        details.cancel();
      });
      const { unmount } = render(DrawerRootUpstreamHost, {
        mode: 'close-watcher',
        onOpenChange: handleOpenChange,
      });
      await tick();

      const watcher = currentWatcher();

      await requestClose();
      expect(watcher.active).toBe(true);

      unmount();
      expect(watcher.active).toBe(false);
    });
  });
});
