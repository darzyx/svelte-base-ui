import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

async function waitSingleFrame() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('<Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider> (browser)', () => {
  beforeEach(async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    await userEvent.unhover(document.body);
  });

  afterEach(() => {
    cleanup();
  });

  describe('inside a plain parent menu', () => {
    it('closes with Escape and returns focus to the highlighted trigger', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowRight}');

      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await userEvent.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByTestId('submenu-list')).toBe(null);
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
      expect(trigger).toHaveAttribute('data-highlighted');
      expect(screen.getByRole('menuitem', { name: 'Rename' })).not.toBe(null);
    });

    it('opens with the cross-axis key and focuses the submenu input', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowRight}');

      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
    });

    it('closes with the cross-axis close key and returns focus to the trigger', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowRight}');

      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await userEvent.keyboard('{ArrowLeft}');

      await waitFor(() => {
        expect(screen.queryByTestId('submenu-list')).toBe(null);
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
    });

    it('hands the cursor back to the submenu input when the open key repeats', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowRight}');

      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowRight}');

      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(screen.getByTestId('submenu-list')).not.toBe(null);
    });

    it('keeps the automatic highlight when the keyboard enters a hover-opened submenu', async () => {
      render(MenuFilterBatchCHost, {
        scenario: 'submenu-plain-parent',
        autoHighlight: 'always',
      });

      const trigger = screen.getByTestId('submenu-trigger');
      await userEvent.hover(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });
      const projects = screen.getByRole('menuitem', { name: 'Projects' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', projects.id);
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });

      await userEvent.keyboard('{ArrowRight}');

      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute('aria-activedescendant', projects.id);
    });

    it('moves along the parent list with the main-axis keys', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await waitFor(() => expect(trigger).toHaveFocus());

      await userEvent.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
      });
    });

    it('closes when the close key arrives while the trigger holds focus', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowRight}');

      await screen.findByRole('searchbox', { name: 'Filter folders' });

      trigger.focus();
      await tick();
      await userEvent.keyboard('{ArrowLeft}');

      await waitFor(() => {
        expect(screen.queryByTestId('submenu-list')).toBe(null);
      });
    });

    it('keeps focus in the submenu input when the pointer crosses the trigger again', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      const trigger = screen.getByTestId('submenu-trigger');
      await userEvent.hover(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });

      fireEvent.mouseMove(input);
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await userEvent.keyboard('ar');
      expect(input).toHaveValue('ar');

      fireEvent.mouseMove(trigger);
      await waitSingleFrame();
      await waitSingleFrame();

      expect(input).toHaveFocus();
      await userEvent.keyboard('c');
      expect(input).toHaveValue('arc');
      expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeVisible();
    });

    it('leaves a key that is neither an axis nor an activation key to the parent', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-plain-parent' });

      await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
      const trigger = screen.getByTestId('submenu-trigger');
      trigger.focus();
      await waitFor(() => expect(trigger).toHaveFocus());

      await userEvent.keyboard('{Home}');

      expect(screen.queryByTestId('submenu-list')).toBe(null);
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
      });
    });
  });
});
