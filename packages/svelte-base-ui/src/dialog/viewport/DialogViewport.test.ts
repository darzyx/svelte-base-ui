import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from '../popup/__fixtures__/DialogPopupWrapper.svelte';
import DialogViewportHost from './__fixtures__/DialogViewportHost.svelte';

describe('<Dialog.Viewport />', () => {
  describeConformance(Dialog.Viewport, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: DialogPopupWrapper,
    wrapperProps: { withPopup: false },
    skipHydration: true,
  }));

  it('renders only when the dialog is mounted by default', async () => {
    const user = userEvent.setup();
    render(DialogViewportHost, { scenario: 'mounted-by-default' });

    expect(screen.queryByTestId('viewport')).toBe(null);

    await user.click(screen.getByText('Open'));

    expect(screen.getByTestId('viewport')).not.toBe(null);
    expect(screen.getByTestId('viewport')).toContainElement(screen.getByTestId('popup'));
  });

  it('stays mounted when used within a keepMounted portal', async () => {
    const { rerender } = render(DialogViewportHost, {
      scenario: 'keep-mounted',
      open: true,
    });

    expect(screen.getByTestId('viewport')).not.toBe(null);

    await rerender({ scenario: 'keep-mounted', open: false });

    expect(screen.getByTestId('viewport')).not.toBe(null);
  });
});
