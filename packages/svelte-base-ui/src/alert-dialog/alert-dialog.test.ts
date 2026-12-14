import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { AlertDialog } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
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
});
