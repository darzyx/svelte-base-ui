import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ToastViewportHost from '../__fixtures__/ToastViewportHost.svelte';

describe('<Toast.Viewport /> browser', () => {
  it('sets the measured frontmost toast height CSS variable', async () => {
    const screen = await render(ToastViewportHost);

    await userEvent.click(screen.getByRole('button', { name: 'add' }));

    await expect
      .poll(() =>
        screen.getByTestId('viewport').element().style.getPropertyValue('--toast-frontmost-height'),
      )
      .not.toBe('');
  });
});
