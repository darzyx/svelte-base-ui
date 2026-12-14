import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TooltipArrowHost from './__fixtures__/TooltipArrowHost.svelte';

describe('<Tooltip.Arrow /> (browser)', () => {
  it('is marked uncentered when it cannot point at the anchor', async () => {
    const screen = await render(TooltipArrowHost, { mode: 'arrow', arrowPadding: 40 });

    await expect.element(screen.getByTestId('arrow')).toHaveAttribute('data-uncentered');
  });

  it('is not marked uncentered when it can point at the anchor', async () => {
    const screen = await render(TooltipArrowHost, {
      mode: 'arrow',
      arrowPadding: 0,
      triggerWidth: 200,
    });

    const arrow = screen.getByTestId('arrow');
    await expect.element(arrow).toHaveAttribute('data-open');
    await expect.poll(() => arrow.element().hasAttribute('data-uncentered')).toBe(false);
  });
});
