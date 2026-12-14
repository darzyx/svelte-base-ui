import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PopoverPopupHost from './__fixtures__/PopoverPopupHost.svelte';

describe('<Popover.Popup /> (browser)', () => {
  it('focuses the popup when the active element becomes display:none', async () => {
    const screen = await render(PopoverPopupHost, { scenario: 'display-none' });

    await vi.waitFor(() => {
      expect(screen.getByTestId('hide-button').element()).toHaveFocus();
    });

    await screen.getByTestId('hide-button').click();

    await vi.waitFor(() => {
      expect(screen.getByTestId('popup').element()).toHaveFocus();
    });
  });
});
