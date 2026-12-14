import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Tooltip } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
import { describeViewportConformance } from '../test/viewportConformanceTests.js';
import Tier3Host from './__fixtures__/Tier3Host.svelte';
import TooltipProviderHost from './__fixtures__/TooltipProviderHost.svelte';

describe('<Tooltip />', () => {
  describeConformance(Tooltip.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Tooltip.Root,
  }));

  it('closes on blur after focus open', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'tooltip', delay: 0 });
    const trigger = getByTestId('tooltip-trigger');

    await fireEvent.focus(trigger);
    await tick();
    expect(getByTestId('tooltip-popup')).toBeInTheDocument();

    await fireEvent.blur(trigger);
    await waitFor(() => {
      expect(queryByTestId('tooltip-popup')).toBeNull();
    });
  });

  it('links aria-describedby when open, closes on Escape, and respects cancel()', async () => {
    let cancelOpen = true;
    const onOpenChange = vi.fn((_open: boolean, details: { cancel: () => void }) => {
      if (cancelOpen) details.cancel();
    });
    const { getByTestId, queryByTestId } = render(Tier3Host, {
      mode: 'tooltip',
      delay: 0,
      onOpenChange,
    });
    const trigger = getByTestId('tooltip-trigger');

    await fireEvent.focus(trigger);
    await tick();
    expect(queryByTestId('tooltip-popup')).toBeNull();

    cancelOpen = false;
    await fireEvent.blur(trigger);
    await fireEvent.focus(trigger);
    await tick();
    const popup = getByTestId('tooltip-popup');
    expect(popup).toHaveAttribute('role', 'tooltip');
    expect(trigger).toHaveAttribute('aria-describedby', popup.id);

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();
    expect(queryByTestId('tooltip-popup')).toBeNull();
  });

  describePopupConformance({
    kind: 'tooltip',
    triggerMouseAction: 'hover',
  });

  describeDetachedTriggersConformance({
    kind: 'tooltip',
    openInteraction: 'hover',
    ariaExpanded: false,
  });

  describeViewportConformance({ kind: 'tooltip', openOn: 'focus' });

  describe('deep behavioral parity', () => {
    it('shares delay group via Tooltip.Provider (opens second tooltip instantly within timeout) and respects disabled', async () => {
      vi.useFakeTimers();
      try {
        const { getByTestId, queryByTestId, unmount } = render(TooltipProviderHost, {
          delay: 300,
          closeDelay: 0,
          timeout: 500,
        });

        const t1 = getByTestId('tt-1');
        const t2 = getByTestId('tt-2');

        await fireEvent.mouseEnter(t1);
        await fireEvent.mouseMove(t1);
        await vi.advanceTimersByTimeAsync(150);
        expect(queryByTestId('tt-popup-1')).toBeNull();

        await vi.advanceTimersByTimeAsync(200);
        await tick();
        expect(getByTestId('tt-popup-1')).toBeInTheDocument();

        // Moving to sibling tooltip within provider timeout opens instantly (0ms delay)
        await fireEvent.mouseLeave(t1);
        await fireEvent.mouseEnter(t2);
        await tick();
        expect(getByTestId('tt-popup-2')).toBeInTheDocument();
        unmount();

        // Disabled tooltip does not open
        const rDis = render(TooltipProviderHost, { delay: 0, disabled: true });
        await fireEvent.mouseEnter(rDis.getByTestId('tt-1'));
        await fireEvent.focus(rDis.getByTestId('tt-1'));
        await tick();
        expect(rDis.queryByTestId('tt-popup-1')).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
