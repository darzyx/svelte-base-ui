import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Dialog } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('<Dialog />', () => {
  describeConformance(Dialog.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Dialog.Root,
    isButtonLike: true,
  }));

  it('cancels open state change when onOpenChange calls eventDetails.cancel()', async () => {
    const onOpenChange = vi.fn((_open: boolean, details: { cancel: () => void }) => {
      details.cancel();
    });
    const { getByTestId, queryByTestId } = render(Tier3Host, {
      mode: 'dialog',
      onOpenChange,
    });

    await fireEvent.click(getByTestId('dialog-trigger'));
    await tick();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(queryByTestId('dialog-popup')).toBeNull();
  });

  it('closes on Escape key when open', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'dialog' });
    await fireEvent.click(getByTestId('dialog-trigger'));
    await tick();
    expect(getByTestId('dialog-popup')).toBeInTheDocument();

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();
    expect(queryByTestId('dialog-popup')).toBeNull();
  });
});
