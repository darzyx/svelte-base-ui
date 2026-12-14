import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { Dialog } from '../index.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import DialogDetachedTriggersHost from './__fixtures__/DialogDetachedTriggersHost.svelte';

describe('<Dialog.Root /> detached triggers', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('does not re-render inactive triggers', () => {
    function renderDialog() {
      const user = userEvent.setup();
      const handle = Dialog.createHandle();
      const bystander = { renders: 0 };

      render(DialogDetachedTriggersHost, {
        scenario: 'no-rerender',
        handle,
        onBystanderRender: () => {
          bystander.renders += 1;
        },
      });

      bystander.renders = 0;
      return {
        user,
        handle,
        bystander,
        trigger1: screen.getByRole('button', { name: 'Trigger 1' }),
        trigger2: screen.getByRole('button', { name: 'Trigger 2' }),
      };
    }

    async function expectOpenedBy(trigger: HTMLElement) {
      expect(await screen.findByTestId('popup')).not.toBe(null);
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
    }

    async function expectClosed(trigger: HTMLElement) {
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }

    it('when the popup opens and closes', async () => {
      const { user, bystander, trigger1 } = renderDialog();

      async function openAndClose() {
        await user.click(trigger1);
        await expectOpenedBy(trigger1);
        await user.keyboard('[Escape]');
        await expectClosed(trigger1);
      }

      await openAndClose();
      await openAndClose();
      expect(bystander.renders).toBe(0);
    });

    it('when the popup moves to another trigger', async () => {
      const { handle, bystander, trigger1, trigger2 } = renderDialog();

      flushSync(() => handle.open('trigger-1'));
      await expectOpenedBy(trigger1);
      flushSync(() => handle.open('trigger-2'));
      await expectOpenedBy(trigger2);
      expect(trigger1).toHaveAttribute('aria-expanded', 'false');
      flushSync(() => handle.close());
      await expectClosed(trigger2);

      expect(bystander.renders).toBe(0);
    });
  });

  it('closes a nonmodal dialog on Escape from an inactive trigger inside a popover on every open', async () => {
    const user = userEvent.setup();
    const dialog = Dialog.createHandle();

    render(DialogDetachedTriggersHost, {
      scenario: 'escape-inactive-inside-popover',
      handle: dialog,
    });

    async function openThenEscapeFromInactiveTrigger() {
      await user.click(screen.getByRole('button', { name: 'Dialog trigger 1' }));
      expect(await screen.findByTestId('dialog')).not.toBe(null);

      flushSync(() => {
        screen.getByRole('button', { name: 'Dialog trigger 2' }).focus();
      });
      await user.keyboard('[Escape]');

      await waitFor(() => {
        expect(screen.queryByTestId('dialog')).toBe(null);
      });
      expect(screen.queryByTestId('popover')).not.toBe(null);
    }

    await openThenEscapeFromInactiveTrigger();
    await openThenEscapeFromInactiveTrigger();
    await openThenEscapeFromInactiveTrigger();
  });

  it('opens a handle-backed dialog as topmost over a dialog that opened while it was closed', async () => {
    const user = userEvent.setup();
    const help = Dialog.createHandle();

    render(DialogDetachedTriggersHost, {
      scenario: 'topmost-over-opened-while-closed',
      handle: help,
    });

    async function openHelp() {
      await user.click(screen.getByRole('button', { name: 'Open help' }));
      expect(await screen.findByTestId('help')).not.toBe(null);
      expect(screen.getByTestId('help')).not.toHaveAttribute('data-nested-dialog-open');
      expect(screen.getByTestId('help').style.getPropertyValue('--nested-dialogs')).toBe('0');
    }

    await user.click(screen.getByRole('button', { name: 'Open section' }));
    expect(await screen.findByTestId('section')).not.toBe(null);

    await openHelp();
    await user.keyboard('[Escape]');
    await waitFor(() => {
      expect(screen.queryByTestId('help')).toBe(null);
    });
    expect(screen.queryByTestId('section')).not.toBe(null);

    await openHelp();
    await user.click(screen.getByTestId('help-backdrop'));
    await waitFor(() => {
      expect(screen.queryByTestId('help')).toBe(null);
    });
    expect(screen.queryByTestId('section')).not.toBe(null);
  });

  it('resets nested state recorded while open when a handle-backed dialog closes', async () => {
    const help = Dialog.createHandle();
    const section = Dialog.createHandle();

    render(DialogDetachedTriggersHost, {
      scenario: 'reset-nested-state-on-close',
      handle: help,
      handle2: section,
    });

    flushSync(() => help.open(null));
    flushSync(() => section.open(null));
    expect(await screen.findByTestId('section')).not.toBe(null);
    await waitFor(() => {
      expect(screen.getByTestId('help')).toHaveAttribute('data-nested-dialog-open');
    });

    flushSync(() => help.close());
    await waitFor(() => {
      expect(screen.queryByTestId('help')).toBe(null);
    });
    expect(screen.queryByTestId('section')).not.toBe(null);

    flushSync(() => help.open(null));
    expect(await screen.findByTestId('help')).not.toHaveAttribute('data-nested-dialog-open');
    expect(screen.getByTestId('help').style.getPropertyValue('--nested-dialogs')).toBe('0');
  });

  it('updates the parent nested state each time a handle-backed nested dialog opens and closes', async () => {
    const user = userEvent.setup();
    const child = Dialog.createHandle();

    render(DialogDetachedTriggersHost, {
      scenario: 'update-parent-nested-repeatedly',
      handle: child,
    });

    const parent = await screen.findByTestId('parent');

    async function openAndCloseChild() {
      await user.click(screen.getByRole('button', { name: 'Open child' }));
      expect(await screen.findByTestId('child')).not.toBe(null);
      await waitFor(() => {
        expect(parent).toHaveAttribute('data-nested-dialog-open');
      });
      expect(parent.style.getPropertyValue('--nested-dialogs')).toBe('1');

      await user.click(screen.getByRole('button', { name: 'Close child' }));
      await waitFor(() => {
        expect(screen.queryByTestId('child')).toBe(null);
      });
      expect(parent).not.toHaveAttribute('data-nested-dialog-open');
      expect(parent.style.getPropertyValue('--nested-dialogs')).toBe('0');
    }

    await openAndCloseChild();
    await openAndCloseChild();
  });

  it('keeps the parent nested state when a closed handle-backed nested dialog mounts', async () => {
    const user = userEvent.setup();
    const handle = Dialog.createHandle();
    const handleParentOpenChange = vi.fn();

    render(DialogDetachedTriggersHost, {
      scenario: 'closed-handle-sibling-preserves-nested',
      handle,
      onOpenChange: handleParentOpenChange,
    });

    await screen.findByTestId('nested');
    expect(screen.getByTestId('parent')).toHaveAttribute('data-nested-dialog-open');

    await user.click(screen.getByTestId('parent-backdrop'));
    expect(handleParentOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('parent')).toBeVisible();
  });

  describe('handle-backed root ownership', () => {
    it('hydrates a detached trigger from the stable fallback store', async () => {
      const handle = Dialog.createHandle();

      const result = await renderAndHydrate({
        component: DialogDetachedTriggersHost,
        props: {
          scenario: 'hydrate-fallback-store',
          handle,
        },
      });

      try {
        const trigger = result.container.querySelector('#trigger') as HTMLElement;
        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'true');
        });
        expect(trigger).toHaveAttribute('data-popup-open');
      } finally {
        result.cleanup();
      }
    });

    it('opens from a descendant layout effect on initial mount', () => {
      const handle = Dialog.createHandle();
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(DialogDetachedTriggersHost, {
        scenario: 'effect-open-on-mount',
        handle,
        onEffectAction: () => handle.open(null),
      });

      const detachedWarned = consoleWarn.mock.calls.some(
        ([message]) =>
          typeof message === 'string' && message.includes('no root using this handle is mounted'),
      );
      consoleWarn.mockRestore();

      expect(detachedWarned).toBe(false);
      expect(handle.isOpen).toBe(true);
    });

    it('opens with a payload from a descendant layout effect on initial mount', () => {
      const handle = Dialog.createHandle<number>();
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(DialogDetachedTriggersHost, {
        scenario: 'effect-open-payload-on-mount',
        handle,
        onEffectAction: () => handle.openWithPayload(8),
      });

      const detachedWarned = consoleWarn.mock.calls.some(
        ([message]) =>
          typeof message === 'string' && message.includes('no root using this handle is mounted'),
      );
      consoleWarn.mockRestore();

      expect(detachedWarned).toBe(false);
      expect(handle.isOpen).toBe(true);
      expect(screen.getByTestId('payload').textContent).toBe('8');
    });

    it('closes from a descendant layout effect on an initially open root', () => {
      const handle = Dialog.createHandle();
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(DialogDetachedTriggersHost, {
        scenario: 'effect-close-on-mount',
        handle,
        onEffectAction: () => handle.close(),
      });

      const detachedWarned = consoleWarn.mock.calls.some(
        ([message]) =>
          typeof message === 'string' && message.includes('no root using this handle is mounted'),
      );
      consoleWarn.mockRestore();

      expect(detachedWarned).toBe(false);
      expect(handle.isOpen).toBe(false);
    });

    it('does not warn for a detached payload open in production', () => {
      const originalEnvironment = process.env.NODE_ENV;
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      process.env.NODE_ENV = 'production';

      try {
        const handle = Dialog.createHandle<number>();

        handle.openWithPayload(8);

        expect(handle.isOpen).toBe(false);
        expect(consoleWarn.mock.calls.length).toBe(0);
      } finally {
        process.env.NODE_ENV = originalEnvironment;
        consoleWarn.mockRestore();
      }
    });

    it('ignores openWithPayload() after the root unmounts and keeps the remounted root without payload', async () => {
      const handle = Dialog.createHandle<number>();

      const { rerender } = render(DialogDetachedTriggersHost, {
        scenario: 'unmounted-root-open-payload',
        handle,
        mounted: true,
      });

      await rerender({
        scenario: 'unmounted-root-open-payload',
        handle,
        mounted: false,
      });

      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        handle.openWithPayload(8);
        expect(
          consoleWarn.mock.calls.filter(
            ([message]) =>
              typeof message === 'string' &&
              message.includes('openWithPayload() was called while no root using this handle'),
          ),
        ).toHaveLength(1);
      } finally {
        consoleWarn.mockRestore();
      }
      expect(handle.isOpen).toBe(false);

      await rerender({
        scenario: 'unmounted-root-open-payload',
        handle,
        mounted: true,
      });
      expect(handle.isOpen).toBe(false);
      expect(screen.getByTestId('payload').textContent).toBe('No payload');
    });

    it('attaches a fresh root store when the handle prop changes to a previously dirtied handle', async () => {
      const user = userEvent.setup();
      const handleA = Dialog.createHandle<number>();
      const handleB = Dialog.createHandle<number>();

      render(DialogDetachedTriggersHost, {
        scenario: 'switch-to-dirtied-handle',
        handle: handleA,
        handle2: handleB,
      });

      flushSync(() => handleB.openWithPayload(8));
      await waitFor(() => {
        expect(screen.getByText('Dirty dialog')).toBeVisible();
      });
      expect(screen.getByTestId('dirty-payload').textContent).toBe('8');

      await user.click(screen.getByRole('button', { name: 'Unmount dirty root' }));
      expect(handleB.isOpen).toBe(false);
      expect(screen.queryByRole('dialog')).toBe(null);
      expect(screen.getByTestId('payload').textContent).toBe('No payload');

      await user.click(screen.getByRole('button', { name: 'Switch to handle B' }));
      expect(handleB.isOpen).toBe(false);
      expect(screen.queryByRole('dialog')).toBe(null);
      expect(screen.getByTestId('payload').textContent).toBe('No payload');

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByText('Dialog Content')).toBeVisible();
      });
      expect(screen.getByTestId('payload').textContent).toBe('1');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('keeps a handle-backed dialog open and controllable across handle swaps on a live root', async () => {
      const user = userEvent.setup();
      const handleA = Dialog.createHandle();
      const handleB = Dialog.createHandle();

      render(DialogDetachedTriggersHost, {
        scenario: 'swap-handle-live-root',
        handle: handleA,
        handle2: handleB,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByText('Dialog Content')).toBeVisible();
      });

      await user.click(screen.getByRole('button', { name: 'Use handle B' }));
      expect(screen.getByText('Dialog Content')).toBeVisible();
      expect(handleB.isOpen).toBe(true);
      expect(handleA.isOpen).toBe(false);
      await waitFor(() => {
        expect(trigger.getAttribute('aria-controls')).toBe(
          screen.getByRole('dialog').getAttribute('id'),
        );
      });

      await user.click(screen.getByRole('button', { name: 'Use handle A' }));
      expect(screen.getByText('Dialog Content')).toBeVisible();
      expect(handleA.isOpen).toBe(true);
      expect(handleB.isOpen).toBe(false);

      flushSync(() => handleA.close());
      await waitFor(() => {
        expect(screen.queryByText('Dialog Content')).toBe(null);
      });
    });

    it('attaches and detaches a handle when the prop toggles on a live root', async () => {
      const user = userEvent.setup();
      const handle = Dialog.createHandle();
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(DialogDetachedTriggersHost, {
        scenario: 'toggle-handle-live-root',
        handle,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      flushSync(() => handle.open('trigger'));
      expect(handle.isOpen).toBe(false);
      expect(screen.queryByRole('dialog')).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Toggle handle' }));
      flushSync(() => handle.open('trigger'));

      await waitFor(() => {
        expect(screen.getByText('Dialog Content')).toBeVisible();
      });
      expect(trigger.getAttribute('aria-controls')).toBe(
        screen.getByRole('dialog').getAttribute('id'),
      );

      flushSync(() => handle.close());
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });

      await user.click(screen.getByRole('button', { name: 'Toggle handle' }));
      flushSync(() => handle.open('trigger'));
      expect(handle.isOpen).toBe(false);
      expect(screen.queryByRole('dialog')).toBe(null);

      const detachedWarnings = consoleWarn.mock.calls.filter(
        ([message]) =>
          typeof message === 'string' && message.includes('no root using this handle is mounted'),
      );
      consoleWarn.mockRestore();
      expect(detachedWarnings).toHaveLength(2);
    });

    it('associates the requested trigger when opened by id in the same commit a root attaches', async () => {
      const handle = Dialog.createHandle<number>();

      render(DialogDetachedTriggersHost, {
        scenario: 'same-commit-open-by-id',
        handle,
        onEffectAction: () => handle.open('trigger'),
      });

      await waitFor(() => {
        expect(screen.getByText('Dialog Content')).toBeVisible();
      });

      const requestedTrigger = screen.getByRole('button', { name: 'Trigger', hidden: true });
      const otherTrigger = screen.getByRole('button', { name: 'Other', hidden: true });
      expect(requestedTrigger).toHaveAttribute('aria-expanded', 'true');
      expect(requestedTrigger.getAttribute('aria-controls')).toBe(
        screen.getByRole('dialog').getAttribute('id'),
      );
      expect(otherTrigger).not.toHaveAttribute('aria-controls');
      expect(screen.getByTestId('payload').textContent).toBe('5');
    });

    describe('multiple roots sharing one handle', () => {
      const overlapWarned = (consoleWarn: ReturnType<typeof vi.spyOn>) =>
        consoleWarn.mock.calls.some(
          ([message]: unknown[]) =>
            typeof message === 'string' && message.includes('more than one mounted root'),
        );

      it('does not warn when one root replaces another during a route transition', async () => {
        vi.useFakeTimers();
        const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          const handle = Dialog.createHandle();

          const { rerender } = render(DialogDetachedTriggersHost, {
            scenario: 'transitioning-roots',
            handle,
            phase: 'outgoing',
          });
          await rerender({ scenario: 'transitioning-roots', handle, phase: 'overlap' });
          await rerender({ scenario: 'transitioning-roots', handle, phase: 'incoming' });

          vi.advanceTimersByTime(20);

          expect(overlapWarned(consoleWarn)).toBe(false);
        } finally {
          consoleWarn.mockRestore();
          vi.useRealTimers();
        }
      });

      it('keeps the newer root attached after the older root unmounts', async () => {
        vi.useFakeTimers();
        try {
          const handle = Dialog.createHandle();

          const { rerender } = render(DialogDetachedTriggersHost, {
            scenario: 'transitioning-roots',
            handle,
            phase: 'outgoing',
          });
          await rerender({ scenario: 'transitioning-roots', handle, phase: 'overlap' });
          await rerender({ scenario: 'transitioning-roots', handle, phase: 'incoming' });

          vi.advanceTimersByTime(20);

          flushSync(() => handle.open(null));

          expect(screen.getByText('Incoming')).toBeVisible();
          expect(screen.queryByText('Outgoing')).toBe(null);
          expect(handle.isOpen).toBe(true);
        } finally {
          vi.useRealTimers();
        }
      });

      it('restores control to the previous root when a newer overlapping root detaches', async () => {
        vi.useFakeTimers();
        const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          const handle = Dialog.createHandle();

          const { rerender } = render(DialogDetachedTriggersHost, {
            scenario: 'transitioning-roots',
            handle,
            phase: 'outgoing',
          });
          await rerender({ scenario: 'transitioning-roots', handle, phase: 'overlap' });
          await rerender({ scenario: 'transitioning-roots', handle, phase: 'outgoing' });

          vi.advanceTimersByTime(20);

          flushSync(() => handle.open(null));

          expect(screen.getByText('Outgoing')).toBeVisible();
          expect(screen.queryByText('Incoming')).toBe(null);
          expect(handle.isOpen).toBe(true);
          expect(overlapWarned(consoleWarn)).toBe(false);
        } finally {
          consoleWarn.mockRestore();
          vi.useRealTimers();
        }
      });
    });
  });

  describe('imperative actions on the handle', () => {
    it('associates an imperative open-by-id with a persistent detached trigger after the root remounts', async () => {
      const user = userEvent.setup();
      const dialog = Dialog.createHandle<number>();

      render(DialogDetachedTriggersHost, {
        scenario: 'imperative-open-by-id-after-remount',
        handle: dialog,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      flushSync(() => dialog.open('trigger'));
      await waitFor(() => {
        expect(screen.getByText('Dialog Content')).toBeVisible();
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger.getAttribute('aria-controls')).toBe(
        screen.getByRole('dialog').getAttribute('id'),
      );
      expect(screen.getByTestId('payload').textContent).toBe('7');

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Unmount root' }),
      );
      expect(screen.queryByRole('dialog')).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Remount root' }));
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });

      flushSync(() => dialog.open('trigger'));
      await waitFor(() => {
        expect(screen.getByText('Dialog Content')).toBeVisible();
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger.getAttribute('aria-controls')).toBe(
        screen.getByRole('dialog').getAttribute('id'),
      );
      expect(screen.getByTestId('payload').textContent).toBe('7');
    });

    it('stops resolving a handle-A trigger after the root switches to handle B', async () => {
      const user = userEvent.setup();
      const handleA = Dialog.createHandle<number>();
      const handleB = Dialog.createHandle<number>();
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        render(DialogDetachedTriggersHost, {
          scenario: 'stop-resolving-handle-a-after-switch-b',
          handle: handleA,
          handle2: handleB,
        });

        const aTrigger = screen.getByRole('button', { name: 'A trigger' });

        flushSync(() => handleA.open('a'));
        await waitFor(() => {
          expect(screen.getByText('Dialog Content')).toBeVisible();
        });
        expect(aTrigger).toHaveAttribute('aria-expanded', 'true');
        flushSync(() => handleA.close());
        await waitFor(() => {
          expect(screen.queryByText('Dialog Content')).toBe(null);
        });

        await user.click(screen.getByRole('button', { name: 'Switch root to B' }));

        consoleWarn.mockClear();
        flushSync(() => handleB.open('a'));
        await waitFor(() => {
          expect(screen.getByText('Dialog Content')).toBeVisible();
        });
        expect(aTrigger).toHaveAttribute('aria-expanded', 'false');
        expect(
          consoleWarn.mock.calls.some(
            ([message]) => typeof message === 'string' && message.includes('No trigger found'),
          ),
        ).toBe(true);
      } finally {
        consoleWarn.mockRestore();
      }
    });

    it('does not associate the only rendered trigger when opened with a payload', async () => {
      const user = userEvent.setup();
      const dialog = Dialog.createHandle<string>();

      render(DialogDetachedTriggersHost, {
        scenario: 'open-with-payload-unassociated',
        handle: dialog,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      flushSync(() => dialog.openWithPayload('from openWithPayload'));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBe(null);
      });

      expect(screen.getByTestId('content').textContent).toBe('from openWithPayload');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).not.toHaveAttribute('aria-controls');
      expect(trigger).not.toHaveAttribute('data-popup-open');

      flushSync(() => dialog.close());
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBe(null);
      });
      expect(screen.getByTestId('content').textContent).toBe('from trigger');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger.getAttribute('aria-controls')).toBe(
        screen.getByRole('dialog').getAttribute('id'),
      );
    });

    it('does not let a trigger that mounts while open replace the programmatic payload', async () => {
      const dialog = Dialog.createHandle<string>();

      const { rerender } = render(DialogDetachedTriggersHost, {
        scenario: 'trigger-mounts-while-open-with-payload',
        handle: dialog,
        showTrigger: false,
      });

      flushSync(() => dialog.openWithPayload('from openWithPayload'));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBe(null);
      });
      expect(screen.getByTestId('content').textContent).toBe('from openWithPayload');

      await rerender({
        scenario: 'trigger-mounts-while-open-with-payload',
        handle: dialog,
        showTrigger: true,
      });

      expect(screen.getByTestId('content').textContent).toBe('from openWithPayload');
      const trigger = screen.getByRole('button', { name: 'Trigger', hidden: true });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).not.toHaveAttribute('aria-controls');
    });

    it('keeps the programmatic payload when a controlled dialog declines a close request', async () => {
      const dialog = Dialog.createHandle<string>();

      const { rerender } = render(DialogDetachedTriggersHost, {
        scenario: 'declined-close-keeps-programmatic-payload',
        handle: dialog,
        showTrigger: false,
      });

      flushSync(() => dialog.openWithPayload('from openWithPayload'));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBe(null);
      });

      flushSync(() => dialog.close());
      expect(screen.queryByRole('dialog')).not.toBe(null);
      expect(dialog.isOpen).toBe(true);

      await rerender({
        scenario: 'declined-close-keeps-programmatic-payload',
        handle: dialog,
        showTrigger: true,
      });

      expect(screen.getByTestId('content').textContent).toBe('from openWithPayload');
      const trigger = screen.getByRole('button', { name: 'Trigger', hidden: true });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).not.toHaveAttribute('aria-controls');
    });
  });
});
