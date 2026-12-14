import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.LinkItem /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  it('closes the menu and navigates when clicking a link item (closeOnClick=true)', async () => {
    render(MenuPartsHost, {
      props: { scenario: 'link-item-router', defaultOpen: true },
    });

    const linkItem = screen.getByRole('menuitem', { name: 'About' });
    await userEvent.click(linkItem);

    await waitFor(() => {
      expect(screen.getByTestId('path').textContent).toBe('/about');
      expect(screen.queryByRole('menu')).toBeNull();
    });
  });

  it('keeps the menu open when closeOnClick=false and does not activate on Space during typeahead', async () => {
    render(MenuPartsHost, {
      props: { scenario: 'link-item-router', defaultOpen: true, closeOnClick: false },
    });

    const menu = screen.getByRole('menu');
    menu.focus();

    await userEvent.keyboard('save as');
    const saveAs = screen.getByRole('menuitem', { name: 'Save As' });
    await waitFor(() => {
      expect(saveAs).toHaveFocus();
    });
    expect(screen.getByTestId('path').textContent).toBe('/');

    await userEvent.click(saveAs);
    await waitFor(() => {
      expect(screen.getByTestId('path').textContent).toBe('/save-as');
    });
    expect(screen.queryByRole('menu')).not.toBeNull();
  });
});
