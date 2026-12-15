import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { Collapsible } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import CollapsibleTestHost from './__fixtures__/CollapsibleTestHost.svelte';

describe('<Collapsible />', () => {
  describeConformance(Collapsible.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Collapsible.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    wrapper: Collapsible.Root,
    renderTag: 'button',
    isButtonLike: true,
  }));

  describeConformance(Collapsible.Panel, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Collapsible.Root,
    wrapperProps: { defaultOpen: true },
    renderTag: 'div',
  }));

  it('toggles panel visibility, ARIA attributes, and CSS panel variables', async () => {
    const onOpenChange = vi.fn();
    const { getByTestId, queryByTestId } = render(CollapsibleTestHost, { onOpenChange });
    const trigger = getByTestId('trigger');

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('data-panel-open');
    expect(queryByTestId('panel')).toBeNull();

    await fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('data-panel-open', '');
    const panel = getByTestId('panel');
    expect(trigger).toHaveAttribute('aria-controls', panel.id);
    expect(panel.style.getPropertyValue('--collapsible-panel-height')).toBeTruthy();

    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(queryByTestId('panel')).toBeNull();
  });

  it('supports keepMounted, hiddenUntilFound + beforematch, and eventDetails.cancel()', async () => {
    const { getByTestId, unmount } = render(CollapsibleTestHost, { hiddenUntilFound: true });
    const panel = getByTestId('panel');
    expect(panel).toHaveAttribute('hidden', 'until-found');

    await fireEvent(panel, new Event('beforematch'));
    expect(getByTestId('trigger')).toHaveAttribute('aria-expanded', 'true');
    unmount();

    const r2 = render(CollapsibleTestHost, {
      onOpenChange: (_open: boolean, details: { cancel: () => void }) => details.cancel(),
    });
    await fireEvent.click(r2.getByTestId('trigger'));
    expect(r2.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'false');
    r2.unmount();

    const rDisabled = render(CollapsibleTestHost, { disabled: true });
    expect(rDisabled.getByTestId('root')).toHaveAttribute('data-disabled', '');
    await fireEvent.click(rDisabled.getByTestId('trigger'));
    expect(rDisabled.getByTestId('trigger')).toHaveAttribute('aria-expanded', 'false');
    rDisabled.unmount();

    const rKeep = render(CollapsibleTestHost, { keepMounted: true });
    expect(rKeep.getByTestId('panel')).toHaveAttribute('hidden');
  });
});
