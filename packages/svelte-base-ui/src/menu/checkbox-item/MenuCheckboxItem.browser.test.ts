import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.CheckboxItem /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  it('toggles when pressing Enter', async () => {
    render(MenuPartsHost, { props: { scenario: 'checkbox-item', defaultOpen: true } });

    const item = screen.getByRole('menuitemcheckbox', { name: 'Item 1' });
    item.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(item).toHaveAttribute('aria-checked', 'true');
    });
  });

  it('does not toggle when pressing Space during typeahead', async () => {
    const onCheckedChange = vi.fn();
    render(MenuPartsHost, {
      props: { scenario: 'checkbox-item-typeahead-space', onCheckedChange },
    });

    const menu = screen.getByRole('menu');
    menu.focus();

    await userEvent.keyboard('save as');
    const saveAs = screen.getByRole('menuitemcheckbox', { name: 'Save As' });
    await waitFor(() => {
      expect(saveAs).toHaveFocus();
    });
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(saveAs).toHaveAttribute('aria-checked', 'false');
  });
});
