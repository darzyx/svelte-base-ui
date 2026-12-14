import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { createToastManager } from '../toast/index.js';
import { firePointer, setupSwipeTestEnv } from '../drawer/__fixtures__/pointerTestUtils.js';
import { renderAndHydrate } from '../test/hydrate.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('Tier 3 Overlays & Popups (Tooltip, PreviewCard, Dialog, AlertDialog, Drawer, Toast)', () => {
  describe('<Tooltip />', () => {
    it('opens on focus, links aria-describedby, and closes on Escape', async () => {
      const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'tooltip', delay: 0 });
      const trigger = getByTestId('tooltip-trigger');

      expect(queryByTestId('tooltip-popup')).toBeNull();
      await fireEvent.focus(trigger);
      await tick();

      const popup = getByTestId('tooltip-popup');
      expect(popup).toHaveAttribute('role', 'tooltip');
      expect(trigger).toHaveAttribute('aria-describedby', popup.id);

      await fireEvent.keyDown(document, { key: 'Escape' });
      await tick();
      expect(queryByTestId('tooltip-popup')).toBeNull();
    });

    it('hydrates Tooltip cleanly from SSR', async () => {
      const result = await renderAndHydrate({
        component: Tier3Host,
        props: { mode: 'tooltip' },
      });
      try {
        expect(result.container.querySelector('[data-testid="tooltip-trigger"]')).not.toBeNull();
      } finally {
        result.cleanup();
      }
    });
  });

  describe('<PreviewCard />', () => {
    it('renders anchor trigger, opens on hover, and closes on Escape', async () => {
      const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'preview-card', delay: 0 });
      const trigger = getByTestId('pc-trigger');
      expect(trigger.tagName).toBe('A');

      await fireEvent.mouseEnter(trigger);
      await tick();
      expect(getByTestId('pc-popup')).toBeInTheDocument();
      expect(getByTestId('pc-backdrop')).toBeInTheDocument();

      await fireEvent.keyDown(document, { key: 'Escape' });
      await tick();
      expect(queryByTestId('pc-popup')).toBeNull();
    });
  });

  describe('<Dialog />', () => {
    it('opens modal dialog, wires ARIA title/description, moves focus, and closes via Close button', async () => {
      const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'dialog' });
      const trigger = getByTestId('dialog-trigger');
      trigger.focus();

      await fireEvent.click(trigger);
      await tick();

      const popup = getByTestId('dialog-popup');
      const title = getByTestId('dialog-title');
      const desc = getByTestId('dialog-desc');

      expect(popup).toHaveAttribute('role', 'dialog');
      expect(popup).toHaveAttribute('aria-modal', 'true');
      expect(popup).toHaveAttribute('aria-labelledby', title.id);
      expect(popup).toHaveAttribute('aria-describedby', desc.id);

      await waitFor(() => {
        expect(getByTestId('dialog-close')).toHaveFocus();
      });

      await fireEvent.click(getByTestId('dialog-close'));
      await tick();
      expect(queryByTestId('dialog-popup')).toBeNull();

      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
    });

    it('tracks nested dialogs (--nested-dialogs, data-nested, data-nested-dialog-open) and closes innermost first on Escape', async () => {
      const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'nested-dialog' });
      await tick();

      const outerPopup = getByTestId('outer-popup');
      const innerPopup = getByTestId('inner-popup');

      expect(outerPopup).toHaveAttribute('data-nested-dialog-open', '');
      expect(outerPopup.style.getPropertyValue('--nested-dialogs')).toBe('1');
      expect(innerPopup).toHaveAttribute('data-nested', '');
      // Nested dialog skips redundant backdrop unless forceRender=true
      expect(queryByTestId('inner-backdrop')).toBeNull();
      expect(getByTestId('outer-backdrop')).toBeInTheDocument();

      await fireEvent.keyDown(document, { key: 'Escape' });
      await tick();
      expect(queryByTestId('inner-popup')).toBeNull();
      expect(getByTestId('outer-popup')).toBeInTheDocument();
      expect(outerPopup.style.getPropertyValue('--nested-dialogs')).toBe('0');
    });

    it('hydrates Dialog cleanly from SSR', async () => {
      const result = await renderAndHydrate({
        component: Tier3Host,
        props: { mode: 'dialog' },
      });
      try {
        expect(result.container.querySelector('[data-testid="dialog-trigger"]')).not.toBeNull();
      } finally {
        result.cleanup();
      }
    });
  });

  describe('<AlertDialog />', () => {
    it('renders role="alertdialog" and ignores outside pointer clicks', async () => {
      const { getByTestId, queryByTestId } = render(Tier3Host, {
        mode: 'alert-dialog',
        defaultOpen: true,
      });
      await tick();

      const popup = getByTestId('ad-popup');
      expect(popup).toHaveAttribute('role', 'alertdialog');
      expect(popup).toHaveAttribute('aria-modal', 'true');

      // Outside click must NOT dismiss AlertDialog
      await fireEvent.pointerDown(document.body, { button: 0, pointerType: 'mouse' });
      await fireEvent.pointerUp(document.body, { button: 0, pointerType: 'mouse' });
      await fireEvent.click(document.body, { detail: 1 });
      await tick();
      expect(getByTestId('ad-popup')).toBeInTheDocument();

      // Close button dismisses cleanly
      await fireEvent.click(getByTestId('ad-close'));
      await tick();
      expect(queryByTestId('ad-popup')).toBeNull();
    });
  });

  describe('<Drawer />', () => {
    it('opens drawer, activates Indent/IndentBackground, and dismisses via swipe gesture', async () => {
      const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'drawer' });
      const indent = getByTestId('drawer-indent');
      const indentBg = getByTestId('drawer-indent-bg');

      expect(indent).toHaveAttribute('data-inactive', '');
      expect(indentBg).toHaveAttribute('data-inactive', '');

      await fireEvent.click(getByTestId('drawer-trigger'));
      await tick();

      const popup = getByTestId('drawer-popup');
      expect(popup).toBeInTheDocument();
      expect(indent).toHaveAttribute('data-active', '');
      expect(indentBg).toHaveAttribute('data-active', '');

      // Swipe down past threshold (> 40px) dismisses drawer
      const env = setupSwipeTestEnv();
      env.pointAt(popup);
      try {
        firePointer.down(popup, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 100,
          timeStamp: 100,
        });
        await tick();
        firePointer.move(popup, {
          pointerId: 1,
          buttons: 1,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 105,
          timeStamp: 110,
        });
        await tick();
        firePointer.move(popup, {
          pointerId: 1,
          buttons: 1,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 600,
          timeStamp: 120,
        });
        await tick();
        expect(popup).toHaveAttribute('data-swiping', '');
        firePointer.up(popup, {
          button: 0,
          buttons: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 100,
          clientY: 600,
          timeStamp: 125,
        });
        await tick();
      } finally {
        env.cleanup();
      }

      expect(queryByTestId('drawer-popup')).toBeNull();
      expect(indent).toHaveAttribute('data-inactive', '');
    });
  });

  describe('<Toast />', () => {
    it('adds, updates, limits, resolves promises, and closes toasts via external createToastManager and useToastManager', async () => {
      const manager = createToastManager();
      const { getByTestId, queryAllByTestId } = render(Tier3Host, {
        mode: 'toast',
        toastManager: manager,
        toastTimeout: 0,
        toastLimit: 2,
      });

      await fireEvent.click(getByTestId('add-toast'));
      await tick();
      expect(queryAllByTestId('toast-title')).toHaveLength(1);
      expect(queryAllByTestId('toast-title')[0]).toHaveTextContent('Saved');

      // External manager add + limit marking
      const id2 = manager.add({ title: 'Second', description: 'Desc 2' });
      const id3 = manager.add({ title: 'Third', description: 'Desc 3' });
      await tick();

      expect(queryAllByTestId('toast-title')).toHaveLength(3);
      // Oldest toast beyond limit=2 gets data-limited on its Root (role="dialog")
      const limitedToasts = document.querySelectorAll('[role="dialog"][data-limited]');
      expect(limitedToasts.length).toBe(1);

      // Update by ID
      manager.update(id2, { title: 'Updated Second' });
      await tick();
      expect(getByTestId(`toast-${id2}`)).toHaveTextContent('Updated Second');

      // Promise toast lifecycle
      const resolved = await manager.promise(Promise.resolve('OK'), {
        loading: 'Loading...',
        success: (val) => `Done: ${val}`,
        error: 'Failed',
      });
      expect(resolved).toBe('OK');
      await tick();
      expect(document.body).toHaveTextContent('Done: OK');

      // Close specific toast
      manager.close(id3);
      await waitFor(() => {
        expect(document.querySelector(`[data-testid="toast-${id3}"]`)).toBeNull();
      });
    });

    it('invokes actionProps onclick and closes via Toast.Close', async () => {
      const manager = createToastManager();
      const onAction = vi.fn();
      const { getByTestId } = render(Tier3Host, {
        mode: 'toast',
        toastManager: manager,
        toastTimeout: 0,
      });

      const id = manager.add({
        title: 'Deleted',
        actionProps: { children: 'Undo', onclick: onAction },
      });
      await tick();

      await fireEvent.click(getByTestId('toast-action'));
      expect(onAction).toHaveBeenCalledTimes(1);

      await fireEvent.click(getByTestId('toast-close'));
      await waitFor(() => {
        expect(document.querySelector(`[data-testid="toast-${id}"]`)).toBeNull();
      });
    });
  });
});
