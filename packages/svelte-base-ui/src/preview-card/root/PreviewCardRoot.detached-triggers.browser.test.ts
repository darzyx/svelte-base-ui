import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { PreviewCard } from '../index.js';
import type { PreviewCardRootChangeEventDetails } from '../types.js';
import PreviewCardDetachedHost from './__fixtures__/PreviewCardDetachedHost.svelte';

afterEach(async () => {
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore
  }
});

describe('<PreviewCard.Root /> detached triggers (browser)', () => {
  describe('handle-backed root ownership', () => {
    it('keeps a default-open root open while a detached trigger migrates after the initial commit', async () => {
      const handle = PreviewCard.createHandle();
      const onOpenChange = vi.fn();

      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'default-open-trigger-after-root',
        handle,
        onOpenChange,
      });

      const trigger = screen.getByRole('link', { name: 'Trigger' });
      await expect.element(trigger).toHaveAttribute('data-popup-open');
      expect(handle.isOpen).toBe(true);
      expect(
        document
          .querySelector('[data-testid="default-open-content"]')
          ?.hasAttribute('data-open'),
      ).toBe(true);
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('multiple triggers within Root', () => {
    it('should open the preview card immediately when hovering another trigger', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'contained-hover-immediate',
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('link', { name: 'Trigger 2' });

      await userEvent.hover(trigger1);
      const popup = screen.getByTestId('popup');
      await expect.element(popup).toBeVisible();
      await expect.element(popup).toHaveTextContent('Content: 1');

      await userEvent.hover(trigger2);
      await expect.element(popup).toBeVisible();
      await expect.element(popup).toHaveTextContent('Content: 2');
    });

    it('should open again after escape when focusing another trigger', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'contained-escape-focus-other',
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('link', { name: 'Trigger 2' }).element() as HTMLElement;

      trigger1.focus();
      await expect.element(screen.getByTestId('popup')).toBeVisible();

      await userEvent.keyboard('{Escape}');
      await expect.poll(() => document.querySelector('[data-testid="popup"]')).toBeNull();

      trigger2.focus();
      await expect.element(screen.getByTestId('popup')).toBeVisible();
    });

    it('should switch immediately when focusing another trigger while open', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'contained-focus-immediate',
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('link', { name: 'Trigger 2' }).element() as HTMLElement;

      trigger1.focus();
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger2.focus();
      await expect.element(screen.getByTestId('content')).toHaveTextContent('2');
    });

    it('should close when the active trigger unmounts', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'contained-unmount-active',
        showFirstTrigger: true,
      });

      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      await screen.rerender({
        scenario: 'contained-unmount-active',
        showFirstTrigger: false,
      });

      await expect.poll(() => document.querySelector('[data-testid="content"]')).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Trigger 2' }).element().hasAttribute('data-popup-open'),
      ).toBe(false);
    });

    it('should remain open when the active trigger unmount close is canceled', async () => {
      const onOpenChange = vi.fn((nextOpen: boolean, details: PreviewCardRootChangeEventDetails) => {
        if (!nextOpen) {
          details.cancel();
        }
      });

      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'contained-unmount-active',
        showFirstTrigger: true,
        onOpenChange,
      });

      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      await screen.rerender({
        scenario: 'contained-unmount-active',
        showFirstTrigger: false,
        onOpenChange,
      });

      await expect.poll(() => onOpenChange.mock.calls.length).toBeGreaterThan(0);
      expect(onOpenChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({ reason: 'none' }),
      );
      expect(
        screen.getByRole('link', { name: 'Trigger 2' }).element().hasAttribute('data-popup-open'),
      ).toBe(false);
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');
    });
  });

  describe('multiple detached triggers', () => {
    it('should reposition to a different trigger when reopened with keepMounted=true', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'detached-keep-mounted-reposition',
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('link', { name: 'Trigger 2' });
      const positioner = screen.getByTestId('positioner');

      await userEvent.hover(trigger1);
      await expect.element(screen.getByText('Content')).toBeVisible();
      await expect
        .poll(() =>
          Math.abs(
            positioner.element().getBoundingClientRect().left -
              trigger1.element().getBoundingClientRect().left,
          ),
        )
        .toBeLessThanOrEqual(2);

      await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
      await expect.element(positioner).toHaveAttribute('hidden');

      await userEvent.hover(trigger2);
      await expect.element(screen.getByText('Content')).toBeVisible();
      await expect
        .poll(() =>
          Math.abs(
            positioner.element().getBoundingClientRect().left -
              trigger2.element().getBoundingClientRect().left,
          ),
        )
        .toBeLessThanOrEqual(2);
    });

    it('should close when the active detached trigger unmounts', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'detached-unmount-active',
        showFirstTrigger: true,
      });

      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      await screen.rerender({
        scenario: 'detached-unmount-active',
        showFirstTrigger: false,
      });

      await expect.poll(() => document.querySelector('[data-testid="content"]')).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Trigger 2' }).element().hasAttribute('data-popup-open'),
      ).toBe(false);
    });

    it('opens immediately when entering trigger B during trigger A close transition', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'detached-close-transition-a-to-b',
        animDurationMs: 300,
        openDelay: 600,
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' }).element();
      const trigger2 = screen.getByRole('link', { name: 'Trigger 2' }).element();
      const popup = screen.getByTestId('popup');

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger1.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      await expect.element(popup).toHaveAttribute('data-ending-style');

      trigger2.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

      await expect.element(screen.getByTestId('content'), { timeout: 250 }).toHaveTextContent('2');
    });

    it('still respects trigger B open delay after trigger A close transition finishes', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'detached-close-transition-a-to-b',
        animDurationMs: 80,
        openDelay: 400,
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' }).element();
      const trigger2 = screen.getByRole('link', { name: 'Trigger 2' }).element();
      const popup = screen.getByTestId('popup');

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger1.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      await expect.element(popup).toHaveAttribute('data-ending-style');

      await expect
        .poll(() => popup.element().hasAttribute('data-ending-style'))
        .toBe(false);
      await expect.element(popup).toHaveAttribute('data-closed');

      trigger2.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      expect(popup.element().hasAttribute('data-closed')).toBe(true);

      await expect.element(popup).toHaveAttribute('data-open');
    });

    it('reopens immediately when re-hovering trigger A during its close transition', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'detached-close-transition-same-trigger',
        animDurationMs: 300,
        openDelay: 350,
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' }).element();
      const popup = screen.getByTestId('popup');

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger1.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      await expect.element(popup).toHaveAttribute('data-ending-style');

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

      await expect.element(popup, { timeout: 200 }).toHaveAttribute('data-open');
      expect(popup.element().hasAttribute('data-closed')).toBe(false);
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');
    });

    it('respects open delay on later same-trigger hovers after close lifecycle finishes', async () => {
      const screen = await render(PreviewCardDetachedHost, {
        scenario: 'detached-close-transition-same-trigger',
        animDurationMs: 300,
        openDelay: 350,
      });

      const trigger1 = screen.getByRole('link', { name: 'Trigger 1' }).element();
      const popup = screen.getByTestId('popup');

      // First cycle: close and immediate re-hover during close lifecycle should reopen.
      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger1.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      await expect.element(popup).toHaveAttribute('data-ending-style');

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await expect.element(popup, { timeout: 200 }).toHaveAttribute('data-open');
      expect(popup.element().hasAttribute('data-closed')).toBe(false);

      // Second cycle: once close lifecycle finishes, a fresh hover must honor openDelay.
      trigger1.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      await expect.element(popup).toHaveAttribute('data-closed');
      await expect
        .poll(() => popup.element().hasAttribute('data-ending-style'))
        .toBe(false);

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      expect(popup.element().hasAttribute('data-closed')).toBe(true);

      await expect.element(popup).toHaveAttribute('data-open');
    });
  });
});
