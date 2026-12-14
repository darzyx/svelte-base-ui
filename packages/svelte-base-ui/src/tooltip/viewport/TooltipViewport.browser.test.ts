import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TooltipViewportHost from './__fixtures__/TooltipViewportHost.svelte';

describe('<Tooltip.Viewport /> (browser)', () => {
  it('anchors the positioner from the far edge while it transitions', async () => {
    const screen = await render(TooltipViewportHost, { mode: 'far-edge' });

    const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
    trigger.focus();

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toHaveAttribute('data-side', 'left');

    await expect.poll(() => (positioner.element() as HTMLElement).style.right).not.toBe('');
    expect((positioner.element() as HTMLElement).style.left).toBe('');
  });

  it('should mirror the instant animation type of the tooltip', async () => {
    const screen = await render(TooltipViewportHost, { mode: 'instant-focus' });

    const trigger = screen.getByRole('button', { name: 'Trigger' }).element() as HTMLElement;
    trigger.focus();

    await expect.element(screen.getByTestId('viewport')).toHaveAttribute('data-instant', 'focus');
  });
});
