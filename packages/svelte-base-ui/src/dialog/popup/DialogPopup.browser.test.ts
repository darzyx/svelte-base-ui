import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { platform } from '../../utils/platform/index.js';
import DialogPopupHost from './__fixtures__/DialogPopupHost.svelte';

describe('<Dialog.Popup /> (browser)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('display: contents ancestors', () => {
    it('keeps initial focus working when the popup is wrapped by a display: contents ancestor', async () => {
      const screen = await render(DialogPopupHost, {
        scenario: 'display-contents-initial-focus',
      });

      await userEvent.click(screen.getByText('Open'));

      await vi.waitFor(() => {
        expect(document.activeElement).toBe(document.querySelector('[data-testid="dialog-input"]'));
      });
    });

    it('keeps trap-focus tab cycling inside the popup when wrapped by a display: contents ancestor', async () => {
      await render(DialogPopupHost, {
        scenario: 'display-contents-trap-focus',
      });

      const popup = document.querySelector('[data-testid="dialog-popup"]') as HTMLElement;
      const firstInput = document.querySelector('[data-testid="first-input"]') as HTMLElement;
      const secondButton = document.querySelector('[data-testid="second-button"]') as HTMLElement;
      const outsideBefore = document.querySelector('[data-testid="outside-before"]') as HTMLElement;
      const outsideAfter = document.querySelector('[data-testid="outside-after"]') as HTMLElement;

      await vi.waitFor(() => {
        expect(document.activeElement).toBe(firstInput);
      });

      const tabForward = () =>
        platform.engine.webkit
          ? userEvent.keyboard('{Alt>}{Tab}{/Alt}')
          : userEvent.tab();
      const tabBackward = () =>
        platform.engine.webkit
          ? userEvent.keyboard('{Alt>}{Shift>}{Tab}{/Shift}{/Alt}')
          : userEvent.tab({ shift: true });

      await tabForward();
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(secondButton);
      });

      await tabForward();
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(firstInput);
      });
      expect(document.activeElement).not.toBe(outsideBefore);
      expect(document.activeElement).not.toBe(outsideAfter);

      await tabBackward();
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(secondButton);
      });
      expect(popup.contains(document.activeElement)).toBe(true);
    });
  });

  describe('nested dialog count', () => {
    it('provides the number of open nested dialogs as a CSS variable', async () => {
      const screen = await render(DialogPopupHost, {
        scenario: 'nested-count-3-levels',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 0' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup0"]')).not.toBe(null);
      });

      const popup0 = document.querySelector('[data-testid="popup0"]') as HTMLElement;
      const computedStyles = getComputedStyle(popup0);

      expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('0');

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 1' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup1"]')).not.toBe(null);
      });

      await vi.waitFor(() => {
        expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('1');
      });

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 2' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup2"]')).not.toBe(null);
      });

      await vi.waitFor(() => {
        expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('2');
      });

      await userEvent.click(screen.getByRole('button', { name: 'Close 2' }));
      await vi.waitFor(() => {
        expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('1');
      });

      await userEvent.click(screen.getByRole('button', { name: 'Close 1' }));
      await vi.waitFor(() => {
        expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('0');
      });
    });

    it('decrements the count when an open nested dialog is unmounted', async () => {
      const screen = await render(DialogPopupHost, {
        scenario: 'nested-count-unmount-open',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 0' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup0"]')).not.toBe(null);
      });

      const popup0 = document.querySelector('[data-testid="popup0"]') as HTMLElement;
      const computedStyles = getComputedStyle(popup0);
      expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('0');

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 1' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup1"]')).not.toBe(null);
      });
      await vi.waitFor(() => {
        expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('1');
      });

      const toggleBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent === 'toggle',
      ) as HTMLButtonElement;
      toggleBtn.click();

      await vi.waitFor(() => {
        expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('0');
      });
    });

    it('does not change the count when a closed nested dialog is unmounted', async () => {
      const screen = await render(DialogPopupHost, {
        scenario: 'nested-count-unmount-closed',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Trigger 0' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup0"]')).not.toBe(null);
      });

      const popup0 = document.querySelector('[data-testid="popup0"]') as HTMLElement;
      const computedStyles = getComputedStyle(popup0);
      expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('0');

      await userEvent.click(screen.getByRole('button', { name: 'toggle' }));
      expect(computedStyles.getPropertyValue('--nested-dialogs').trim()).toBe('0');
    });

    it('increments for nested alert dialog and decrements on close (cross-type)', async () => {
      const screen = await render(DialogPopupHost, {
        scenario: 'nested-count-alert-dialog',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Open Dialog' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="parent-dialog"]')).not.toBe(null);
      });

      const parent = document.querySelector('[data-testid="parent-dialog"]') as HTMLElement;
      expect(getComputedStyle(parent).getPropertyValue('--nested-dialogs').trim()).toBe('0');

      await userEvent.click(screen.getByRole('button', { name: 'Open Alert' }));
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="nested-alert"]')).not.toBe(null);
      });
      await vi.waitFor(() => {
        expect(getComputedStyle(parent).getPropertyValue('--nested-dialogs').trim()).toBe('1');
      });

      await userEvent.click(screen.getByRole('button', { name: 'Close Alert' }));
      await vi.waitFor(() => {
        expect(getComputedStyle(parent).getPropertyValue('--nested-dialogs').trim()).toBe('0');
      });
    });
  });
});
