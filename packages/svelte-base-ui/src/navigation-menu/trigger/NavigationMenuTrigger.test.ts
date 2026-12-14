import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';
import NavMenuTriggerHost from '../__fixtures__/NavMenuTriggerHost.svelte';

describe('<NavigationMenu.Trigger />', () => {
  describeConformance(NavigationMenu.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'list-item' },
  }));

  it('applies the data-disabled style hook only when disabled', async () => {
    render(NavMenuTriggerHost, { scenario: 'disabled-toggle' });

    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('data-disabled', '');

    await fireEvent.click(screen.getByText('enable'));
    expect(trigger).not.toHaveAttribute('data-disabled');
  });

  it('opens a vertical menu with the mirrored arrow key in RTL mode', async () => {
    const user = userEvent.setup();
    render(NavMenuTriggerHost, { scenario: 'rtl-vertical' });

    const trigger = screen.getByRole('button', { name: 'Overview' });
    trigger.focus();

    await user.keyboard('{ArrowLeft}');

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Quick Start' })).toBeVisible();
    });
  });
});
