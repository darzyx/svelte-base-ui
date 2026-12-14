import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlertDialog } from '../alert-dialog/index.js';
import { Dialog } from '../dialog/index.js';
import { REASONS } from '../internals/reasons.js';
import DialogRootSharedHost from './__fixtures__/DialogRootSharedHost.svelte';

export interface DialogRootSharedConfig {
  variant: 'dialog' | 'alert-dialog';
  popupRole: 'dialog' | 'alertdialog';
}

/**
 * Svelte 5 port of upstream `dialogRootSharedTests.tsx`.
 * Tests Root behavior shared between `Dialog` and `AlertDialog`:
 * `onOpenChange` details, `bind:this` imperative `close()`/`unmount()` + `preventUnmountOnClose()`,
 * and detached handle `openWithPayload()` / `close()`.
 */
export function describeDialogRootShared(config: DialogRootSharedConfig): void {
  const { variant, popupRole } = config;
  const createHandle = variant === 'dialog' ? Dialog.createHandle : AlertDialog.createHandle;
  const queryPopup = () => screen.queryByRole(popupRole);

  describe('Dialog root shared behavior', () => {
    describe('prop: onOpenChange', () => {
      it('reports the trigger and reason when opened by a trigger and closed by a close button', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn();

        render(DialogRootSharedHost, {
          variant,
          mode: 'basic',
          onOpenChange: handleOpenChange,
        });

        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);

        expect(handleOpenChange).toHaveBeenCalledTimes(1);
        expect(handleOpenChange).toHaveBeenNthCalledWith(
          1,
          true,
          expect.objectContaining({ reason: REASONS.triggerPress, trigger }),
        );

        await user.click(screen.getByRole('button', { name: 'Close' }));

        expect(handleOpenChange).toHaveBeenCalledTimes(2);
        expect(handleOpenChange).toHaveBeenNthCalledWith(
          2,
          false,
          expect.objectContaining({ reason: REASONS.closePress }),
        );
      });
    });

    describe('imperative actions via bind:this', () => {
      it('unmounts the popup when the `unmount` method is called', async () => {
        const user = userEvent.setup();
        let actions: { close: () => void; unmount: () => void } | null = null;

        render(DialogRootSharedHost, {
          variant,
          mode: 'actions',
          onReady: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
          onOpenChange: (open: boolean, details: any) => {
            if (!open) {
              details.preventUnmountOnClose();
            }
          },
        });

        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);
        expect(await screen.findByRole(popupRole)).toBeVisible();

        await user.click(screen.getByRole('button', { name: 'Close' }));
        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });
        expect(screen.getByRole(popupRole, { hidden: true })).toHaveAttribute('data-closed');

        actions!.unmount();

        await waitFor(() => {
          expect(screen.queryByRole(popupRole, { hidden: true })).toBe(null);
        });
      });

      it('clears manual unmount state after the `unmount` method is called', async () => {
        const user = userEvent.setup();
        let actions: { close: () => void; unmount: () => void } | null = null;
        let shouldPreventUnmount = true;

        render(DialogRootSharedHost, {
          variant,
          mode: 'actions',
          onReady: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
          onOpenChange: (open: boolean, details: any) => {
            if (!open && shouldPreventUnmount) {
              shouldPreventUnmount = false;
              details.preventUnmountOnClose();
            }
          },
        });

        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);
        expect(await screen.findByRole(popupRole)).toBeVisible();

        await user.click(screen.getByRole('button', { name: 'Close' }));
        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });
        expect(screen.getByRole(popupRole, { hidden: true })).toHaveAttribute('data-closed');

        actions!.unmount();
        await waitFor(() => {
          expect(screen.queryByRole(popupRole, { hidden: true })).toBe(null);
        });

        // The next close unmounts on its own again.
        await user.click(trigger);
        expect(await screen.findByRole(popupRole)).toBeVisible();

        await user.click(screen.getByRole('button', { name: 'Close' }));
        await waitFor(() => {
          expect(screen.queryByRole(popupRole, { hidden: true })).toBe(null);
        });
      });

      it('closes the popup when the `close` method is called', async () => {
        let actions: { close: () => void; unmount: () => void } | null = null;
        const handleOpenChange = vi.fn();

        render(DialogRootSharedHost, {
          variant,
          mode: 'actions',
          defaultOpen: true,
          onOpenChange: handleOpenChange,
          onReady: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
        });

        expect(screen.getByRole(popupRole)).toBeVisible();

        actions!.close();

        await waitFor(() => {
          expect(queryPopup()).toBe(null);
        });
        expect(handleOpenChange).toHaveBeenCalledTimes(1);
        expect(handleOpenChange).toHaveBeenNthCalledWith(
          1,
          false,
          expect.objectContaining({ reason: REASONS.imperativeAction }),
        );
      });
    });

    describe('imperative actions on the handle', () => {
      it('opens with a payload set programmatically', async () => {
        const handle = createHandle<number>();
        render(DialogRootSharedHost, {
          variant,
          mode: 'handle',
          handle,
        });

        const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
        const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
        expect(queryPopup()).toBe(null);

        handle.openWithPayload(8);
        await waitFor(() => {
          expect(queryPopup()).not.toBe(null);
        });

        expect(screen.getByTestId('content')).toHaveTextContent('8');
        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        expect(trigger2).toHaveAttribute('aria-expanded', 'false');

        handle.close();
        await waitFor(() => {
          expect(queryPopup()).toBe(null);
        });
      });
    });
  });
}
