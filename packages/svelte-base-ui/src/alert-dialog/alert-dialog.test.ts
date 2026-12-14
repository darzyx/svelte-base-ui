import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { AlertDialog } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describeDialogRootShared } from '../test/dialogRootSharedTests.js';
import { describeDetachedTriggersConformance } from '../test/detachedTriggersConformanceTests.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('<AlertDialog />', () => {
  describeConformance(AlertDialog.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: AlertDialog.Root,
    isButtonLike: true,
  }));

  it('renders role="alertdialog", ignores outside press, and closes via Close button', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'alert-dialog' });

    await fireEvent.click(getByTestId('ad-trigger'));
    await tick();

    const popup = getByTestId('ad-popup');
    expect(popup).toHaveAttribute('role', 'alertdialog');
    expect(popup).toHaveAttribute('aria-modal', 'true');

    // Outside click must NOT dismiss AlertDialog
    await fireEvent.mouseDown(document.body);
    await fireEvent.click(document.body);
    await tick();
    expect(getByTestId('ad-popup')).toBeInTheDocument();

    await fireEvent.click(getByTestId('ad-close'));
    await tick();
    expect(queryByTestId('ad-popup')).toBeNull();
  });

  it('wires title/description ARIA, closes on Escape, and honors onOpenChange cancel()', async () => {
    let blockClose = true;
    const onOpenChange = vi.fn((_open: boolean, details: { cancel: () => void }) => {
      if (blockClose) details.cancel();
    });
    const { getByTestId, queryByTestId } = render(Tier3Host, {
      mode: 'alert-dialog',
      defaultOpen: true,
      onOpenChange,
    });
    await tick();

    const popup = getByTestId('ad-popup');
    expect(popup).toHaveAttribute('aria-labelledby', getByTestId('ad-title').id);
    expect(popup).toHaveAttribute('aria-describedby', getByTestId('ad-desc').id);

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();
    expect(getByTestId('ad-popup')).toBeInTheDocument();

    blockClose = false;
    await fireEvent.keyDown(document, { key: 'Escape' });
    await tick();
    expect(queryByTestId('ad-popup')).toBeNull();
  });

  describePopupConformance({
    kind: 'alert-dialog',
    triggerMouseAction: 'click',
    expectedPopupRole: 'alertdialog',
    expectedAriaHasPopupValue: 'dialog',
  });

  describeDialogRootShared({
    variant: 'alert-dialog',
    popupRole: 'alertdialog',
  });

  describeDetachedTriggersConformance({ kind: 'alert-dialog', openInteraction: 'click' });
});
