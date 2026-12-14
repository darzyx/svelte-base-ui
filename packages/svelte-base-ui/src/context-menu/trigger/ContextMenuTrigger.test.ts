import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { ContextMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ContextMenuTriggerHost from '../__fixtures__/ContextMenuTriggerHost.svelte';

describe('<ContextMenu.Trigger />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describeConformance(ContextMenu.Trigger, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ContextMenu.Root,
  }));

  describe('behavior', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    it('throws when rendered outside ContextMenu.Root', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        expect(() => render(ContextMenu.Trigger)).toThrow(
          'Base UI: ContextMenuRootContext is missing. ContextMenu parts must be placed within <ContextMenu.Root>.',
        );
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('should open menu on right click (context menu event)', async () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'basic' } });

      const trigger = screen.getByTestId('trigger');
      await fireEvent.contextMenu(trigger);
      await tick();

      expect(screen.queryByRole('menu')).not.toBe(null);
    });

    it('adds open state attributes', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(ContextMenuTriggerHost, { props: { scenario: 'default-open' } });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('data-popup-open', '');

      await user.keyboard('{Escape}');
      expect(trigger).not.toHaveAttribute('data-popup-open');
    });

    it('should call onOpenChange when menu is opened via right click', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'basic', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      await fireEvent.contextMenu(trigger);
      await tick();

      expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
    });

    it('does not cancel opening menu on mouseup after mousedown outside before 500ms', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'basic', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      await fireEvent.mouseDown(trigger);
      await fireEvent.contextMenu(trigger);

      vi.advanceTimersByTime(499);
      await tick();

      expect(onOpenChange.mock.calls.length).toBe(1);
      expect(onOpenChange.mock.lastCall?.[0]).toBe(true);

      await fireEvent.mouseUp(document.body);

      vi.advanceTimersByTime(1);
      await tick();

      expect(onOpenChange.mock.calls.length).toBe(1);
    });

    it('cancels opening menu on mouseup after mousedown outside after 500ms', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'basic', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      await fireEvent.mouseDown(trigger);
      await fireEvent.contextMenu(trigger);

      vi.advanceTimersByTime(501);
      await tick();

      await fireEvent.mouseUp(document.body);
      await tick();

      expect(onOpenChange.mock.calls.length).toBe(2);
      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
    });

    it('keeps the menu open when the context-menu gesture ends inside its positioner', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'positioner-testid', onOpenChange } });

      await fireEvent.contextMenu(screen.getByTestId('trigger'));
      vi.advanceTimersByTime(501);
      await tick();
      await fireEvent.mouseUp(screen.getByTestId('positioner'));
      await tick();

      expect(onOpenChange.mock.calls).toHaveLength(1);
      expect(screen.queryByRole('menu')).not.toBe(null);
    });

    it('keeps the root menu open when the context-menu gesture ends in a portaled submenu', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'submenu', onOpenChange } });

      await fireEvent.contextMenu(screen.getByTestId('trigger'));
      vi.advanceTimersByTime(501);
      await tick();
      await fireEvent.mouseUp(screen.getByTestId('submenu-popup'));
      await tick();

      expect(onOpenChange.mock.calls).toHaveLength(1);
      expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
    });

    it('aborts the pending document mouseup listener when the trigger unmounts', async () => {
      const onOpenChange = vi.fn();

      const { rerender } = render(ContextMenuTriggerHost, {
        props: { scenario: 'unmount-trigger', onOpenChange, showTrigger: true },
      });

      await fireEvent.contextMenu(screen.getByTestId('trigger'));

      await rerender({ scenario: 'unmount-trigger', onOpenChange, showTrigger: false });

      vi.advanceTimersByTime(501);
      await tick();
      await fireEvent.mouseUp(document.body);
      await tick();

      expect(onOpenChange.mock.calls).toHaveLength(1);
      expect(screen.queryByRole('menu')).not.toBe(null);
    });

    describe('prop: disabled', () => {
      it('does not open on right-click when disabled', async () => {
        const onOpenChange = vi.fn();

        render(ContextMenuTriggerHost, { props: { scenario: 'disabled', onOpenChange } });

        const trigger = screen.getByTestId('trigger');
        await fireEvent.contextMenu(trigger);
        await tick();

        expect(screen.queryByTestId('popup')).toBe(null);
        expect(onOpenChange.mock.calls.length).toBe(0);
      });

      it('does not block the native context menu when disabled', async () => {
        render(ContextMenuTriggerHost, { props: { scenario: 'disabled' } });

        const trigger = screen.getByTestId('trigger');
        const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });

        trigger.dispatchEvent(event);
        await tick();

        expect(event.defaultPrevented).toBe(false);
      });
    });

    it('blocks native context menus on both internal and external backdrops', () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'backdrops' } });

      const internalBackdrop = document.querySelector(
        '[data-base-ui-portal] > [data-base-ui-inert][role="presentation"]',
      )!;
      const externalBackdrop = screen.getByTestId('backdrop');
      const internalEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      const externalEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      const outsideEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });

      internalBackdrop.dispatchEvent(internalEvent);
      externalBackdrop.dispatchEvent(externalEvent);
      document.body.dispatchEvent(outsideEvent);

      expect(internalEvent.defaultPrevented).toBe(true);
      expect(externalEvent.defaultPrevented).toBe(true);
      expect(outsideEvent.defaultPrevented).toBe(false);
    });

    it('blocks native context menus in a portal mounted inside the trigger DOM subtree', async () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'portal-inside-trigger' } });
      await tick();

      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      screen.getByTestId('popup').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('blocks the native context menu when onContextMenu skips the Base UI handler', () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'prevent-handler' } });

      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      screen.getByTestId('trigger').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('should handle nested context menus correctly', async () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'nested' } });

      const innerTrigger = screen.getByText('inner');
      const outerTrigger = screen.getByText('outer');

      await fireEvent.contextMenu(innerTrigger);
      await tick();

      expect(screen.queryByTestId('inner-menu')).not.toBe(null);
      expect(screen.queryByTestId('outer-menu')).toBe(null);

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await tick();

      expect(screen.queryByTestId('inner-menu')).toBe(null);

      await fireEvent.contextMenu(outerTrigger);
      await tick();

      expect(screen.queryByTestId('outer-menu')).not.toBe(null);
      expect(screen.queryByTestId('inner-menu')).toBe(null);
    });
  });
});
