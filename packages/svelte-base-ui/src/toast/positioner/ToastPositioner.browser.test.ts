import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ToastPositionerHost from '../__fixtures__/ToastPositionerHost.svelte';

describe('<Toast.Positioner /> browser', () => {
  it('positions an anchored toast against its anchor element', async () => {
    const screen = await render(ToastPositionerHost, { mode: 'anchored' });

    const anchor = screen.getByRole('button', { name: 'anchor' });
    await userEvent.click(anchor);

    const positioner = screen.getByTestId('anchored');
    await expect.element(positioner).toHaveAttribute('data-side', 'bottom');

    const anchorRect = anchor.element().getBoundingClientRect();
    await expect
      .poll(() => positioner.element().getBoundingClientRect().top)
      .toBeCloseTo(anchorRect.bottom + 8, 0);
  });
});
