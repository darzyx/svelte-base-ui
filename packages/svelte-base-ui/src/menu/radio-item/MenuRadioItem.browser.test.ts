import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.RadioItem /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  it('does not select when pressing Space during typeahead', async () => {
    const onValueChange = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'radio-item-typeahead-space', onValueChange },
    });

    const menu = screen.getByRole('menu');
    menu.focus();

    await userEvent.keyboard('save as');
    const saveAs = screen.getByRole('menuitemradio', { name: 'Save As' });
    await waitFor(() => {
      expect(saveAs).toHaveFocus();
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(saveAs).toHaveAttribute('aria-checked', 'false');
  });
});
