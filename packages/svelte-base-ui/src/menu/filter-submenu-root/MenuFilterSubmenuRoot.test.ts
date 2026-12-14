import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import type { MenuFilterProviderChangeEventDetails } from '../index.js';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

describe('<Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider>', () => {
  describe('prop: value', () => {
    it('renders the controlled query and reports changes', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(MenuFilterBatchCHost, {
        scenario: 'submenu-controlled-value',
        onValueChange: (nextValue: string, details: MenuFilterProviderChangeEventDetails) =>
          onValueChange(nextValue, details.reason),
      });

      const input = screen.getByRole('searchbox', { name: 'Filter folders' });
      expect(input).toHaveValue('pro');
      expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBe(null);

      await user.clear(input);

      expect(onValueChange).toHaveBeenCalledWith('', 'input-clear');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Archive' })).not.toBe(null);
      });
    });

    it('keeps the uncontrolled query when the change is canceled', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'submenu-cancel-value' });

      const input = screen.getByRole('searchbox', { name: 'Filter folders' });
      await user.type(input, 'x');

      expect(input).toHaveValue('pro');
    });
  });

  describe('filtered submenu trigger navigation', () => {
    it('prevents native scrolling when moving along the parent menu', async () => {
      render(MenuFilterBatchCHost, { scenario: 'submenu-trigger-scroll' });
      const trigger = screen.getByRole('menuitem', { name: 'More' });
      trigger.focus();
      await tick();
      expect(await fireEvent.keyDown(trigger, { key: 'ArrowDown' })).toBe(false);
      expect(screen.getByRole('menuitem', { name: 'Next' })).toHaveFocus();
    });
  });

  describe('closing a filtered submenu from the keyboard', () => {
    it('ignores a close key that composes text in the submenu input', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'submenu-ime-close' });

      screen.getByRole('menuitem', { name: 'More' }).focus();
      await tick();
      await user.keyboard('{ArrowRight}');
      const input = await screen.findByRole('searchbox', { name: 'Filter child actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await fireEvent.keyDown(input, { key: 'ArrowLeft', keyCode: 229, which: 229 });

      expect(screen.getByRole('menuitem', { name: 'More' })).toHaveAttribute('data-popup-open');
      expect(input).toHaveFocus();
    });

    it.each([
      { parentFilterable: false, submenuFilterable: true },
      { parentFilterable: true, submenuFilterable: false },
      { parentFilterable: true, submenuFilterable: true },
    ])(
      'moves a horizontal parent on when a vertical submenu closes on its main-axis key (filterable parent: $parentFilterable, filterable submenu: $submenuFilterable)',
      async ({ parentFilterable, submenuFilterable }) => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, {
          scenario: 'submenu-horizontal-parent',
          parentFilterable,
          submenuFilterable,
        });

        screen.getByRole('button', { name: 'Actions' }).focus();
        await tick();
        await user.keyboard('{Enter}');
        const initialFocus = parentFilterable
          ? await screen.findByRole('searchbox', { name: 'Filter actions' })
          : await screen.findByRole('menuitem', { name: 'First' });
        await waitFor(() => expect(initialFocus).toHaveFocus());
        await user.keyboard('{ArrowRight}');
        const trigger = screen.getByRole('menuitem', { name: 'More' });
        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-highlighted');
        });

        await user.keyboard('{ArrowDown}');
        await screen.findByTestId('submenu');
        await user.keyboard('{ArrowLeft}');

        await waitFor(() => {
          expect(screen.queryByTestId('submenu')).toBe(null);
        });
        expect(screen.getByRole('menuitem', { name: 'First' })).toHaveAttribute('data-highlighted');
        expect(trigger).not.toHaveAttribute('data-highlighted');
      },
    );

    it.each([false, true])(
      'does not wrap a filterable parent when closing from its first item (filterable submenu: %s)',
      async (submenuFilterable) => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, {
          scenario: 'submenu-horizontal-parent',
          parentFilterable: true,
          submenuFilterable,
          firstSubmenu: true,
        });

        screen.getByRole('button', { name: 'Actions' }).focus();
        await tick();
        await user.keyboard('{Enter}');
        const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
        const trigger = screen.getByRole('menuitem', { name: 'More' });
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', trigger.id);
        });

        await user.keyboard('{ArrowDown}');
        await screen.findByTestId('submenu');
        await user.keyboard('{ArrowLeft}');

        await waitFor(() => {
          expect(screen.queryByTestId('submenu')).toBe(null);
        });
        expect(input).toHaveFocus();
        expect(input).toHaveAttribute('aria-activedescendant', trigger.id);
        expect(screen.getByRole('menuitem', { name: 'Last' })).not.toHaveAttribute(
          'data-highlighted',
        );
      },
    );

    it(
      'moves a filterable parent on when a submenu portaled into a shadow root closes',
      async () => {
      const user = userEvent.setup();
      const host = document.createElement('div');
      document.body.append(host);
      const shadowRoot = host.attachShadow({ mode: 'open' });

      try {
        render(MenuFilterBatchCHost, {
          scenario: 'submenu-horizontal-parent',
          parentFilterable: true,
          submenuFilterable: false,
          shadowContainer: shadowRoot,
        });

        screen.getByRole('button', { name: 'Actions' }).focus();
        await tick();
        await user.keyboard('{Enter}');
        await waitFor(() => {
          expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
        });
        await user.keyboard('{ArrowRight}');
        const trigger = screen.getByRole('menuitem', { name: 'More' });
        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-highlighted');
        });

        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          expect(shadowRoot.querySelector('[data-testid="submenu"]')).not.toBe(null);
        });
        await user.keyboard('{ArrowLeft}');

        await waitFor(() => {
          expect(shadowRoot.querySelector('[data-testid="submenu"]')).toBe(null);
        });
        expect(screen.getByRole('menuitem', { name: 'First' })).toHaveAttribute('data-highlighted');
      } finally {
        host.remove();
      }
    });
  });
});
