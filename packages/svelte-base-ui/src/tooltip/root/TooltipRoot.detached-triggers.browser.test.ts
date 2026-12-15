import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { Tooltip } from '../index.js';
import type { TooltipRootChangeEventDetails } from '../types.js';
import TooltipDetachedHost from './__fixtures__/TooltipDetachedHost.svelte';

afterEach(async () => {
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore
  }
});

describe('<Tooltip.Root /> detached triggers (browser)', () => {
  describe('handle-backed root ownership', () => {
    it('keeps a default-open root open while a detached trigger migrates after the initial commit', async () => {
      const handle = Tooltip.createHandle();
      const onOpenChange = vi.fn();

      const screen = await render(TooltipDetachedHost, {
        scenario: 'default-open-trigger-after-root',
        handle,
        onOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await expect.element(trigger).toHaveAttribute('data-popup-open');
      expect(handle.isOpen).toBe(true);
      expect(
        document.querySelector('[data-testid="default-open-content"]')?.hasAttribute('data-open'),
      ).toBe(true);
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('multiple triggers within Root', () => {
    it('hands off open state and payload to a trigger with its own DOM id while open', async () => {
      const screen = await render(TooltipDetachedHost, {
        scenario: 'contained-custom-id-handoff',
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' }).element() as HTMLElement;

      trigger1.focus();
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger2.focus();
      await expect.element(screen.getByTestId('content')).toHaveTextContent('2');
      await expect
        .element(screen.getByRole('button', { name: 'Trigger 2' }))
        .toHaveAttribute('data-popup-open');
    });

    it('should close when the active trigger unmounts', async () => {
      const screen = await render(TooltipDetachedHost, {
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
        screen.getByRole('button', { name: 'Trigger 2' }).element().hasAttribute('data-popup-open'),
      ).toBe(false);
    });

    it('should remain open when the active trigger unmount close is canceled', async () => {
      const onOpenChange = vi.fn((nextOpen: boolean, details: TooltipRootChangeEventDetails) => {
        if (!nextOpen) {
          details.cancel();
        }
      });

      const screen = await render(TooltipDetachedHost, {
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
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'none' }));
      expect(
        screen.getByRole('button', { name: 'Trigger 2' }).element().hasAttribute('data-popup-open'),
      ).toBe(false);
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');
    });
  });

  describe('multiple detached triggers', () => {
    it('should close when focusing a disabled trigger while another trigger is open', async () => {
      const screen = await render(TooltipDetachedHost, {
        scenario: 'detached-focus-disabled',
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' }).element() as HTMLElement;

      trigger1.focus();
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger2.focus();
      await expect.poll(() => document.querySelector('[data-testid="content"]')).toBeNull();
      expect(trigger2.hasAttribute('data-popup-open')).toBe(false);
    });

    it('should close when the active detached trigger unmounts', async () => {
      const screen = await render(TooltipDetachedHost, {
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
        screen.getByRole('button', { name: 'Trigger 2' }).element().hasAttribute('data-popup-open'),
      ).toBe(false);
    });

    it('should close when hovering a disabled trigger while another trigger is open', async () => {
      const screen = await render(TooltipDetachedHost, {
        scenario: 'detached-hover-disabled',
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' }).element() as HTMLElement;

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger1.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger1.dispatchEvent(
        new MouseEvent('mouseleave', { bubbles: false, relatedTarget: trigger2 }),
      );
      trigger2.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger2.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      await expect.poll(() => document.querySelector('[data-testid="content"]')).toBeNull();
      expect(trigger2.hasAttribute('data-popup-open')).toBe(false);
    });

    it('should switch to a rendered disabled button trigger when trigger hover is enabled', async () => {
      const screen = await render(TooltipDetachedHost, {
        scenario: 'detached-hover-rendered-disabled-button',
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' }).element() as HTMLElement;

      trigger1.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger1.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('1');

      trigger1.dispatchEvent(
        new MouseEvent('mouseleave', { bubbles: false, relatedTarget: trigger2 }),
      );
      trigger2.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      trigger2.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      await expect.element(screen.getByTestId('content')).toHaveTextContent('2');
      await expect
        .element(screen.getByRole('button', { name: 'Trigger 2' }))
        .toHaveAttribute('data-popup-open');
    });
  });
});
