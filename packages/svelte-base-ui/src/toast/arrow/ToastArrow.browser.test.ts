import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ToastArrowHost from '../__fixtures__/ToastArrowHost.svelte';

describe('<Toast.Arrow /> browser', () => {
  it('mirrors the resolved side of its positioner', async () => {
    const screen = await render(ToastArrowHost, { mode: 'anchored' });

    await userEvent.click(screen.getByRole('button', { name: 'anchor' }));

    const arrow = screen.getByTestId('arrow');
    await expect.element(arrow).toHaveAttribute('data-side', 'bottom');
    await expect.element(arrow).toHaveAttribute('aria-hidden', 'true');
  });
});
