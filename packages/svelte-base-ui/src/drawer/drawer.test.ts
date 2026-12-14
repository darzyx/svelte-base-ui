import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Drawer } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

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
    try {
      const onOpenChange = vi.fn();
      const { getByTestId, queryByTestId } = render(Tier3Host, {
        mode: 'drawer',
        defaultOpen: true,
        onOpenChange,
      });
      await tick();

      const popup = getByTestId('drawer-popup');
      expect(popup).toHaveAttribute('aria-labelledby', getByTestId('drawer-title').id);
      expect(popup).toHaveAttribute('aria-describedby', getByTestId('drawer-desc').id);

      // Slow small drag below distance & velocity thresholds does NOT dismiss
      await fireEvent.pointerDown(popup, { button: 0, pointerId: 1, clientX: 50, clientY: 100 });
      vi.advanceTimersByTime(250);
      await fireEvent.pointerMove(popup, { pointerId: 1, clientX: 50, clientY: 112 });
      expect(popup).toHaveAttribute('data-swiping', '');
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('12px');
      await fireEvent.pointerUp(popup, { pointerId: 1, clientX: 50, clientY: 112 });
      await tick();
      expect(getByTestId('drawer-popup')).toBeInTheDocument();

      // Drag past threshold dismisses with swipe reason
      await fireEvent.pointerDown(popup, { button: 0, pointerId: 2, clientX: 50, clientY: 100 });
      await fireEvent.pointerMove(popup, { pointerId: 2, clientX: 50, clientY: 200 });
      await fireEvent.pointerUp(popup, { pointerId: 2, clientX: 50, clientY: 200 });
      await tick();
      expect(queryByTestId('drawer-popup')).toBeNull();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: 'swipe' }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
