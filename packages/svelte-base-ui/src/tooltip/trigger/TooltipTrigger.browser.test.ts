import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import TooltipTriggerHost from './__fixtures__/TooltipTriggerHost.svelte';

afterEach(async () => {
  try {
    await userEvent.hover(document.body, { position: { x: 0, y: 0 } });
  } catch {
    // ignore
  }
});

describe('<Tooltip.Trigger /> (browser)', () => {
  it('opens on delayed hover when rendered as a disabled toolbar button', async () => {
    const screen = await render(TooltipTriggerHost, { mode: 'toolbar-disabled' });

    const trigger = screen.getByTestId('trigger');

    await expect.element(trigger).not.toHaveAttribute('disabled');
    await expect.element(trigger).toHaveAttribute('aria-disabled', 'true');

    await userEvent.hover(trigger);

    await expect.element(screen.getByTestId('popup')).toBeVisible();
  });
});
