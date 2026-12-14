import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { PreviewCard } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
import { describeViewportConformance } from '../test/viewportConformanceTests.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('<PreviewCard />', () => {
  describeConformance(PreviewCard.Trigger, () => ({
    refInstanceof: HTMLAnchorElement,
    wrapper: PreviewCard.Root,
    componentProps: { href: 'https://example.com' },
  }));

  it('opens on focus and closes on Escape', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'preview-card', delay: 0 });
    const trigger = getByTestId('pc-trigger');

    await fireEvent.focus(trigger);
    await tick();
    expect(getByTestId('pc-popup')).toBeInTheDocument();

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();
    expect(queryByTestId('pc-popup')).toBeNull();
  });

  it('opens on hover, sets data-popup-open on trigger, and honors cancel()', async () => {
    let shouldCancel = true;
    const onOpenChange = vi.fn((_open: boolean, details: { cancel: () => void }) => {
      if (shouldCancel) details.cancel();
    });
    const { getByTestId, queryByTestId } = render(Tier3Host, {
      mode: 'preview-card',
      delay: 0,
      onOpenChange,
    });
    const trigger = getByTestId('pc-trigger');

    await fireEvent.mouseEnter(trigger);
    await tick();
    expect(queryByTestId('pc-popup')).toBeNull();

    shouldCancel = false;
    await fireEvent.mouseLeave(trigger);
    await fireEvent.mouseEnter(trigger);
    await tick();
    expect(trigger).toHaveAttribute('data-popup-open', '');
    expect(getByTestId('pc-popup')).toBeInTheDocument();
  });

  describePopupConformance({
    kind: 'preview-card',
    triggerMouseAction: 'hover',
  });

  describeDetachedTriggersConformance({
    kind: 'preview-card',
    openInteraction: 'hover',
    ariaExpanded: false,
  });

  describeViewportConformance({ kind: 'preview-card', openOn: 'focus' });

  it('waits for configured hover delay before opening and cancels if mouse leaves early', async () => {
    vi.useFakeTimers();
    try {
      const { getByTestId, queryByTestId } = render(Tier3Host, {
        mode: 'preview-card',
        delay: 400,
      });
      const trigger = getByTestId('pc-trigger');

      await fireEvent.mouseEnter(trigger);
      await vi.advanceTimersByTimeAsync(200);
      expect(queryByTestId('pc-popup')).toBeNull();

      // Leaving before delay cancels open
      await fireEvent.mouseLeave(trigger);
      await vi.advanceTimersByTimeAsync(300);
      expect(queryByTestId('pc-popup')).toBeNull();

      // Hovering full delay opens popup
      await fireEvent.mouseEnter(trigger);
      await vi.advanceTimersByTimeAsync(450);
      await tick();
      expect(getByTestId('pc-popup')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
