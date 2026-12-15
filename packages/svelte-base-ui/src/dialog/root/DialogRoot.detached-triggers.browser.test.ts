import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { Dialog } from '../index.js';
import DialogDetachedTriggersHost from './__fixtures__/DialogDetachedTriggersHost.svelte';

describe('<Dialog.Root /> detached triggers (browser)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('multiple triggers within Root', () => {
    it('keeps the payload reactive', async () => {
      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'multiple-triggers-within-root-reactive-payload',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Dialog 1' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="content"]')?.textContent).toBe('1');
      });

      await userEvent.click(screen.getByRole('button', { name: 'Update payloads' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="content"]')?.textContent).toBe('8');
      });
    });
  });

  describe('multiple detached triggers', () => {
    it('attaches fresh root state when the root remounts after being unmounted while open', async () => {
      const testDialog = Dialog.createHandle();

      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'remount-after-unmount-while-open',
        handle: testDialog,
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      const trigger1El = document.querySelector('#trigger-1') as HTMLElement;
      const trigger2El = document.querySelector('#trigger-2') as HTMLElement;

      await userEvent.click(trigger1);
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      });

      await userEvent.click(screen.getByRole('button', { name: 'Unmount root' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBe(null);
      });

      await userEvent.click(screen.getByRole('button', { name: 'Remount root' }));
      expect(document.querySelector('[role="dialog"]')).toBe(null);
      await vi.waitFor(() => {
        expect(trigger1El.getAttribute('aria-expanded')).toBe('false');
      });

      await userEvent.click(trigger1);
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      });

      expect(trigger1El.getAttribute('aria-expanded')).toBe('true');
      expect(trigger1El.getAttribute('aria-controls')).toBe(
        document.querySelector('[role="dialog"]')?.getAttribute('id'),
      );
      expect(trigger2El.getAttribute('aria-expanded')).toBe('false');
    });

    it('resets stale payload when a handle-backed root remounts', async () => {
      const testDialog = Dialog.createHandle<number>();

      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'remount-resets-stale-payload',
        handle: testDialog,
      });

      expect(document.querySelector('[data-testid="payload"]')?.textContent).toBe('No payload');

      flushSync(() => testDialog.openWithPayload(8));
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      });
      expect(document.querySelector('[data-testid="payload"]')?.textContent).toBe('8');

      await userEvent.click(screen.getByRole('button', { name: 'Unmount root' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="payload"]')).toBe(null);
      });

      await userEvent.click(screen.getByRole('button', { name: 'Remount root' }));
      expect(document.querySelector('[role="dialog"]')).toBe(null);
      expect(document.querySelector('[data-testid="payload"]')?.textContent).toBe('No payload');
    });

    it('notifies persistent detached triggers after attaching fresh root state on remount', async () => {
      const testDialog = Dialog.createHandle();

      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'remount-notifies-persistent-trigger',
        handle: testDialog,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const triggerEl = document.querySelector('#trigger') as HTMLElement;

      await userEvent.click(trigger);
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      });

      expect(triggerEl.getAttribute('aria-expanded')).toBe('true');
      expect(triggerEl.getAttribute('aria-controls')).toBe(
        document.querySelector('[role="dialog"]')?.getAttribute('id'),
      );

      await userEvent.click(screen.getByRole('button', { name: 'Unmount root' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBe(null);
      });

      await userEvent.click(screen.getByRole('button', { name: 'Remount root' }));
      expect(document.querySelector('[role="dialog"]')).toBe(null);

      await vi.waitFor(() => {
        expect(triggerEl.getAttribute('aria-expanded')).toBe('false');
      });
      expect(triggerEl.hasAttribute('aria-controls')).toBe(false);
    });

    it('resets stale controlled open state when a handle-backed root remounts uncontrolled', async () => {
      const testDialog = Dialog.createHandle();

      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'remount-controlled-to-uncontrolled',
        handle: testDialog,
      });

      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      });

      const unmountBtn = document.querySelector('[role="dialog"] button') as HTMLButtonElement;
      unmountBtn.click();
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBe(null);
      });

      await userEvent.click(screen.getByRole('button', { name: 'Remount uncontrolled root' }));
      expect(document.querySelector('[role="dialog"]')).toBe(null);
    });

    it('does not warn when a handle-backed root remounts controlled after being uncontrolled', async () => {
      const testDialog = Dialog.createHandle();
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        const screen = await render(DialogDetachedTriggersHost, {
          scenario: 'remount-uncontrolled-to-controlled',
          handle: testDialog,
        });

        await userEvent.click(screen.getByRole('button', { name: 'Unmount root' }));
        expect(document.querySelector('[role="dialog"]')).toBe(null);

        await userEvent.click(screen.getByRole('button', { name: 'Remount controlled root' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).not.toBe(null);
        });

        expect(
          consoleError.mock.calls.some(([message]) => {
            return (
              typeof message === 'string' &&
              message.includes('controlled') &&
              message.includes('open')
            );
          }),
        ).toBe(false);
      } finally {
        consoleError.mockRestore();
      }
    });

    it('keeps ARIA controls in sync when a detached handle is recreated while open', async () => {
      const { rerender } = await render(DialogDetachedTriggersHost, {
        scenario: 'handle-recreated-while-open',
        handle: Dialog.createHandle(),
      });

      let trigger = document.querySelector('#trigger') as HTMLElement;
      let popup = document.querySelector('[data-testid="popup"]') as HTMLElement;

      await vi.waitFor(() => {
        expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));
      });

      await rerender({
        scenario: 'handle-recreated-while-open',
        handle: Dialog.createHandle(),
      });

      trigger = document.querySelector('#trigger') as HTMLElement;
      popup = document.querySelector('[data-testid="popup"]') as HTMLElement;

      await vi.waitFor(() => {
        expect(trigger.getAttribute('aria-controls')).toBe(popup.getAttribute('id'));
      });
    });

    it('keeps the payload reactive', async () => {
      const testDialog = Dialog.createHandle<() => number>();

      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'detached-reactive-payload',
        handle: testDialog,
      });

      await userEvent.click(screen.getByRole('button', { name: 'Dialog 1' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="content"]')?.textContent).toBe('1');
      });

      await userEvent.click(screen.getByRole('button', { name: 'Update payloads' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="content"]')?.textContent).toBe('8');
      });
    });

    it('closes a non-modal dialog with Escape from an inactive detached trigger', async () => {
      const testDialog = Dialog.createHandle();

      const screen = await render(DialogDetachedTriggersHost, {
        scenario: 'escape-from-inactive-detached-trigger',
        handle: testDialog,
      });

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 1' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      });

      const inactiveTrigger = screen
        .getByRole('button', { name: 'Trigger 2' })
        .element() as HTMLElement;
      inactiveTrigger.focus();
      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBe(null);
      });
    });
  });
});
