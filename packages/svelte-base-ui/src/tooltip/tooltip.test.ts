import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Tooltip } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
import { describeViewportConformance } from '../test/viewportConformanceTests.js';
import Tier3Host from './__fixtures__/Tier3Host.svelte';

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
});
