import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { AlertDialog } from '../index.js';
import AlertDialogRootUpstreamHost from './__fixtures__/AlertDialogRootUpstreamHost.svelte';

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('<AlertDialog.Root />', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  it('ARIA attributes', async () => {
    render(AlertDialogRootUpstreamHost, { scenario: 'aria' });

    const popup = screen.queryByRole('alertdialog');
    expect(popup).not.toBe(null);

    expect(screen.getByText('title text').getAttribute('id')).toBe(
      popup?.getAttribute('aria-labelledby'),
    );
    expect(screen.getByText('description text').getAttribute('id')).toBe(
      popup?.getAttribute('aria-describedby'),
    );
  });

  it('synchronizes trigger ARIA attributes when initially open with a handle', async () => {
    const handle = AlertDialog.createHandle();

    render(AlertDialogRootUpstreamHost, { scenario: 'sync-contained', handle });

    const trigger = screen.getByText('Open');
    const popup = screen.getByRole('alertdialog');

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));
  });

  it('synchronizes detached trigger ARIA attributes when initially open with a handle', async () => {
    const handle = AlertDialog.createHandle();

    render(AlertDialogRootUpstreamHost, { scenario: 'sync-detached', handle });

    const trigger = screen.getByText('Open');
    const popup = screen.getByRole('alertdialog');

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));
    expect(handle.isOpen).toBe(true);
  });

  it('does not re-render inactive detached triggers when the popup opens and closes', async () => {
    const user = userEvent.setup();
    const handle = AlertDialog.createHandle();
    const bystander = { renders: 0 };

    render(AlertDialogRootUpstreamHost, {
      scenario: 'no-rerender',
      handle,
      onBystanderRender: () => {
        bystander.renders += 1;
      },
    });

    const trigger = screen.getByRole('button', { name: 'Trigger 1' });

    async function openAndClose() {
      await user.click(trigger);
      expect(await screen.findByTestId('popup')).not.toBe(null);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await user.click(screen.getByRole('button', { name: 'Close' }));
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

  it('renders a viewport', async () => {
    render(AlertDialogRootUpstreamHost, { scenario: 'viewport' });

    expect(screen.getByTestId('viewport')).toContainElement(screen.getByRole('alertdialog'));
  });

  describe('prop: onOpenChange', () => {
    it('does not close when the backdrop is clicked', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();

      render(AlertDialogRootUpstreamHost, {
        scenario: 'backdrop-click',
        onOpenChange: handleOpenChange,
      });

      await user.click(screen.getByRole('presentation', { hidden: true }));

      expect(handleOpenChange.mock.calls.length).toBe(0);
      expect(screen.queryByRole('alertdialog')).not.toBe(null);
    });

    it('keeps the trigger data-popup-open attribute and handle.isOpen when a controlled close is vetoed', async () => {
      const user = userEvent.setup();
      const handle = AlertDialog.createHandle();

      render(AlertDialogRootUpstreamHost, {
        scenario: 'vetoed-close',
        handle,
      });

      const trigger = screen.getByRole('button', { name: 'Open' });
      await user.click(trigger);

      await screen.findByRole('alertdialog');
      expect(trigger).toHaveAttribute('data-popup-open');
      expect(handle.isOpen).toBe(true);

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.getByRole('alertdialog')).toHaveAttribute('data-open');
      expect(trigger).toHaveAttribute('data-popup-open');
      expect(handle.isOpen).toBe(true);
    });
  });

  describe('handle-backed roots', () => {
    it('rewires the trigger and keeps pointer dismissal disabled after the root remounts while open', async () => {
      const user = userEvent.setup();
      const testDialog = AlertDialog.createHandle();

      render(AlertDialogRootUpstreamHost, {
        scenario: 'remount-while-open',
        handle: testDialog,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      await user.click(trigger);

      let popup = await screen.findByRole('alertdialog');
      expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));

      await user.click(within(popup).getByRole('button', { name: 'Unmount root' }));
      expect(screen.queryByRole('alertdialog')).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Remount root' }));
      expect(screen.queryByRole('alertdialog')).toBe(null);

      await user.click(trigger);

      popup = await screen.findByRole('alertdialog');
      expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));

      await user.click(screen.getByRole('presentation', { hidden: true }));
      await flushMicrotasks();

      expect(screen.queryByRole('alertdialog')).not.toBe(null);
      expect(testDialog.isOpen).toBe(true);
    });

    it('enforces alert dialog state for handle-backed roots', async () => {
      const user = userEvent.setup();
      const handle = AlertDialog.createHandle();

      render(AlertDialogRootUpstreamHost, {
        scenario: 'enforces-state',
        handle,
      });

      expect(screen.getByTestId('alert-dialog-state')).toHaveAttribute('data-modal', 'true');
      expect(screen.getByTestId('alert-dialog-state')).toHaveAttribute(
        'data-disable-pointer-dismissal',
        'true',
      );
      expect(screen.getByTestId('alert-dialog-state')).toHaveAttribute('data-role', 'alertdialog');

      await user.click(screen.getByRole('button', { name: 'Open' }));

      expect(await screen.findByRole('alertdialog')).not.toBe(null);
      expect(handle.isOpen).toBe(true);

      await user.click(screen.getByRole('presentation', { hidden: true }));
      await flushMicrotasks();

      expect(screen.queryByRole('alertdialog')).not.toBe(null);
      expect(handle.isOpen).toBe(true);
    });
  });
});
