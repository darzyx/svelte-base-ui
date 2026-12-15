import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Drawer } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';
import DrawerDeepHost from './__fixtures__/DrawerDeepHost.svelte';

describe('<Drawer />', () => {
  describeConformance(Drawer.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Drawer.Root,
    isButtonLike: true,
  }));

  it('opens Drawer, sets swipe direction attribute, and closes via Close button', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'drawer' });

    await fireEvent.click(getByTestId('drawer-trigger'));
    await tick();

    const popup = getByTestId('drawer-popup');
    expect(popup).toHaveAttribute('role', 'dialog');
    expect(popup).toHaveAttribute('data-swipe-direction', 'down');

    await fireEvent.click(getByTestId('drawer-close'));
    await tick();
    expect(queryByTestId('drawer-popup')).toBeNull();
  });

  it('tracks swipe movement CSS variables, dismisses past threshold, and ignores small slow drags', async () => {
    vi.useFakeTimers();
    const heightSpy = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
    const originalElementFromPoint = document.elementFromPoint;
    try {
      const onOpenChange = vi.fn();
      const { getByTestId, queryByTestId } = render(Tier3Host, {
        mode: 'drawer',
        defaultOpen: true,
        onOpenChange,
      });
      await tick();

      const popup = getByTestId('drawer-popup');
      document.elementFromPoint = () => popup;
      expect(popup).toHaveAttribute('aria-labelledby', getByTestId('drawer-title').id);
      expect(popup).toHaveAttribute('aria-describedby', getByTestId('drawer-desc').id);

      // Slow small drag below distance & velocity thresholds does NOT dismiss
      await fireEvent.pointerDown(popup, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 50,
        clientY: 100,
      });
      await fireEvent.pointerMove(popup, { buttons: 1, pointerId: 1, clientX: 50, clientY: 100 });
      vi.advanceTimersByTime(250);
      await fireEvent.pointerMove(popup, { buttons: 1, pointerId: 1, clientX: 50, clientY: 112 });
      expect(popup).toHaveAttribute('data-swiping', '');
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('12px');
      await fireEvent.pointerUp(popup, { pointerId: 1, clientX: 50, clientY: 112 });
      await tick();
      expect(getByTestId('drawer-popup')).toBeInTheDocument();

      // Drag past threshold dismisses with swipe reason
      await fireEvent.pointerDown(popup, {
        button: 0,
        buttons: 1,
        pointerId: 2,
        clientX: 50,
        clientY: 100,
      });
      await fireEvent.pointerMove(popup, { buttons: 1, pointerId: 2, clientX: 50, clientY: 100 });
      await fireEvent.pointerMove(popup, { buttons: 1, pointerId: 2, clientX: 50, clientY: 220 });
      await fireEvent.pointerUp(popup, { pointerId: 2, clientX: 50, clientY: 220 });
      await tick();
      expect(queryByTestId('drawer-popup')).toBeNull();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: 'swipe' }),
      );
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      heightSpy.mockRestore();
      vi.useRealTimers();
    }
  });

  describe('deep behavioral parity', () => {
    it('supports horizontal swipeDirection="right" and tracks --drawer-swipe-movement-x', async () => {
      const onOpenChange = vi.fn();
      const { getByTestId, queryByTestId } = render(DrawerDeepHost, {
        swipeDirection: 'right',
        onOpenChange,
      });
      await tick();

      const popup = getByTestId('drawer-popup');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => popup;
      try {
        expect(popup).toHaveAttribute('data-swipe-direction', 'right');

        await fireEvent.pointerDown(popup, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 50,
          clientY: 100,
        });
        await fireEvent.pointerMove(popup, { buttons: 1, pointerId: 1, clientX: 50, clientY: 100 });
        await fireEvent.pointerMove(popup, {
          buttons: 1,
          pointerId: 1,
          clientX: 200,
          clientY: 100,
        });
        expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBeTruthy();
        await fireEvent.pointerUp(popup, { pointerId: 1, clientX: 200, clientY: 100 });
        await tick();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }

      expect(queryByTestId('drawer-popup')).toBeNull();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: 'swipe' }),
      );
    });

    it('blocks outside-press dismissal when disablePointerDismissal=true and supports nested drawers', async () => {
      const { getByTestId, queryByTestId, unmount } = render(DrawerDeepHost, {
        disablePointerDismissal: true,
      });
      await tick();
      await fireEvent.pointerDown(getByTestId('drawer-outside'));
      await fireEvent.click(getByTestId('drawer-outside'));
      await tick();
      expect(getByTestId('drawer-popup')).toBeInTheDocument();

      // Escape still closes
      await fireEvent.keyDown(document, { key: 'Escape' });
      await tick();
      expect(queryByTestId('drawer-popup')).toBeNull();
      unmount();

      // Nested drawers track --nested-drawers and data-nested-drawer-open
      const rNested = render(DrawerDeepHost, { nested: true });
      await tick();
      const outer = rNested.getByTestId('drawer-popup');
      const inner = rNested.getByTestId('nested-popup');
      expect(outer).toHaveAttribute('data-nested-drawer-open', '');
      expect(inner).toHaveAttribute('data-nested', '');
      expect(outer.style.getPropertyValue('--nested-drawers')).toBe('1');
    });

    it('supports non-modal drawer (modal=false) without aria-modal', async () => {
      const { getByTestId } = render(DrawerDeepHost, { modal: false });
      await tick();
      const popup = getByTestId('drawer-popup');
      expect(popup).toHaveAttribute('role', 'dialog');
      expect(popup).not.toHaveAttribute('aria-modal', 'true');
    });
  });
});
