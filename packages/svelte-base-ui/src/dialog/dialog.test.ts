import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Dialog } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describeDialogRootShared } from '../test/dialogRootSharedTests.js';
import { describePopupFocusProps } from '../test/popupFocusPropsTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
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

  it('wires aria-labelledby, aria-describedby, aria-modal, and closes via Close button', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'dialog', defaultOpen: true });
    await tick();

    const popup = getByTestId('dialog-popup');
    expect(popup).toHaveAttribute('role', 'dialog');
    expect(popup).toHaveAttribute('aria-modal', 'true');
    expect(popup).toHaveAttribute('aria-labelledby', getByTestId('dialog-title').id);
    expect(popup).toHaveAttribute('aria-describedby', getByTestId('dialog-desc').id);

    await fireEvent.click(getByTestId('dialog-close'));
    await tick();
    expect(queryByTestId('dialog-popup')).toBeNull();
  });

  it('tracks nested dialogs with --nested-dialogs and data-nested attributes', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'nested-dialog' });
    await tick();

    const outer = getByTestId('outer-popup');
    const inner = getByTestId('inner-popup');
    expect(outer).toHaveAttribute('data-nested-dialog-open', '');
    expect(outer.style.getPropertyValue('--nested-dialogs')).toBe('1');
    expect(inner).toHaveAttribute('data-nested', '');

    await fireEvent.click(getByTestId('inner-close'));
    await tick();
    expect(queryByTestId('inner-popup')).toBeNull();
    expect(outer.style.getPropertyValue('--nested-dialogs')).toBe('0');
  });

  describePopupConformance({
    kind: 'dialog',
    triggerMouseAction: 'click',
    expectedPopupRole: 'dialog',
  });

  describeDialogRootShared({
    variant: 'dialog',
    popupRole: 'dialog',
  });

  describePopupFocusProps({ kind: 'dialog-modal' });
  describePopupFocusProps({ kind: 'dialog-non-modal' });
  describeDetachedTriggersConformance({ kind: 'dialog', openInteraction: 'click' });
});
