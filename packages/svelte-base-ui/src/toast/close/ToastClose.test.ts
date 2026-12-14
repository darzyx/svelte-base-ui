import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastCloseHost from '../__fixtures__/ToastCloseHost.svelte';

describe('<Toast.Close />', () => {
  describeConformance(Toast.Close, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('closes the toast when clicked', async () => {
    const user = userEvent.setup();
    render(ToastCloseHost);

    const button = screen.getByRole('button', { name: 'add' });
    const viewport = screen.getByTestId('viewport');

    await user.click(button);
    await tick();

    expect(screen.getByTestId('title')).not.toBe(null);

    viewport.focus();
    await tick();

    const closeButton = screen.getByRole('button', { name: 'close-press' });
    await user.click(closeButton);
    await tick();

    expect(screen.queryByTestId('title')).toBe(null);
  });
});
