import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import MenuFilterBatchAHost from '../__fixtures__/MenuFilterBatchAHost.svelte';

describe('<Menu.SubmenuTrigger /> (filterable)', () => {
  it('keeps real focus on the parent input until the submenu opens', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'submenu-trigger-focus' });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    input.focus();
    await tick();

    await user.keyboard('{ArrowDown}{ArrowDown}');

    const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
    expect(input).toHaveAttribute('aria-activedescendant', submenuTrigger.id);
    expect(submenuTrigger).toHaveAttribute('tabindex', '-1');
    expect(input).toHaveFocus();

    await user.click(submenuTrigger);

    const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
    await waitFor(() => {
      expect(submenuInput).toHaveFocus();
    });
  });

  describe('accessible semantics of a plain submenu', () => {
    it('reports a menu popup on a trigger whose submenu has no filter', () => {
      render(MenuFilterBatchAHost, { scenario: 'submenu-trigger-plain-haspopup' });

      expect(screen.getByRole('menuitem', { name: 'Sort by' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });

    it('lets a consumer override aria-haspopup', () => {
      render(MenuFilterBatchAHost, { scenario: 'submenu-trigger-override-haspopup' });

      expect(screen.getByRole('menuitem', { name: 'Move to' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });

    it('lets a consumer override aria-haspopup on the root trigger', () => {
      render(MenuFilterBatchAHost, { scenario: 'root-trigger-override-haspopup' });

      expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });
  });
});
