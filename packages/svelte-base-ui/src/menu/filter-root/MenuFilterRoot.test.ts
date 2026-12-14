import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import MenuFilterRootPart1Host from '../__fixtures__/MenuFilterRootPart1Host.svelte';

// Mainline tests assert the non-WebKit path; MenuFilterRoot.webkit.test.ts covers its compatibility state.
vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return {
    platform: {
      ...actual.platform,
      engine: { ...actual.platform.engine, webkit: false },
      screenReader: { ...actual.platform.screenReader, voiceOver: false },
    },
  };
});

function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('opening with a query', () => {
    it('keeps the matching items mounted', async () => {
      const user = userEvent.setup();
      const trackedNodes = { Rename: new Set<Element>(), Copy: new Set<Element>() };
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'opening-with-query', trackedNodes },
      });

      const trigger = screen.getByRole('button', { name: 'Actions' });
      await user.click(trigger);

      const rename = await screen.findByRole('menuitem', { name: 'Rename' });
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Copy' })).toBe(null);
      });
      expect(trackedNodes.Copy.size).toBe(1);
      expect(trackedNodes.Rename.size).toBe(1);
      expect(rename).toContainElement([...trackedNodes.Rename][0] as HTMLElement);
    });
  });

  describe('filtering', () => {
    it('highlights the first item while keeping input focus when opened with the keyboard', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'basic-actions' } });

      const trigger = screen.getByRole('button', { name: 'Actions' });
      trigger.focus();
      await user.keyboard('[Enter]');

      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).not.toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );
    });

    it('marks the input focus-visible when the menu is opened with a pointer', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'basic-actions' } });

      await user.click(screen.getByRole('button', { name: 'Actions' }));

      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute('data-highlighted');
    });

    describe('prop: autoHighlight', () => {
      it('automatically highlights the first match after the user types', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, { props: { scenario: 'auto-highlight-default' } });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        expect(input).not.toHaveAttribute('aria-activedescendant');

        await user.type(input, 'd');

        const duplicate = screen.getByRole('menuitem', { name: 'Duplicate' });
        await waitFor(() => {
          expect(duplicate).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', duplicate.id);

        await user.type(input, 'el');

        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await waitFor(() => {
          expect(deleteItem).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
      });

      it('updates the active descendant when filtering replaces a custom-id item', async () => {
        const view = render(MenuFilterRootPart1Host, {
          props: { scenario: 'custom-id-items', controlledValue: '' },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', 'apple-item');
        });

        flushSync(() => {
          view.rerender({ scenario: 'custom-id-items', controlledValue: 'ban' });
        });

        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', 'banana-item');
        });
        expect(screen.queryByRole('menuitem', { name: 'Apple' })).toBe(null);
      });

      it('always highlights the first item when autoHighlight is "always"', async () => {
        render(MenuFilterRootPart1Host, { props: { scenario: 'auto-highlight-always' } });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        const rename = screen.getByRole('menuitem', { name: 'Rename' });

        await waitFor(() => {
          expect(rename).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', rename.id);
      });

      it.each([true, 'always'] as const)(
        'keeps a highlight when typing does not change the trimmed query with autoHighlight=%s',
        async (autoHighlight) => {
          const user = userEvent.setup();
          render(MenuFilterRootPart1Host, {
            props: { scenario: 'auto-highlight-google', autoHighlight },
          });

          const input = screen.getByRole('searchbox', { name: 'Filter actions' });
          await user.type(input, 'Google');

          const firstItem = screen.getByRole('menuitem', { name: 'Google Calendar' });
          await waitFor(() => {
            expect(firstItem).toHaveAttribute('data-highlighted');
          });

          await user.type(input, ' ');

          await waitFor(() => {
            expect(firstItem).toHaveAttribute('data-highlighted');
          });
          expect(input).toHaveAttribute('aria-activedescendant', firstItem.id);
        },
      );

      it.each([true, 'always'] as const)(
        'does not allow arrow navigation to escape when autoHighlight is %s',
        async (autoHighlight) => {
          const user = userEvent.setup();
          render(MenuFilterRootPart1Host, {
            props: { scenario: 'auto-highlight-open-2', autoHighlight },
          });

          const input = screen.getByRole('searchbox', { name: 'Filter actions' });
          if (autoHighlight === true) {
            await user.type(input, 'e');
          } else {
            input.focus();
          }

          const firstItem = screen.getByRole('menuitem', { name: 'Rename' });
          await waitFor(() => {
            expect(firstItem).toHaveAttribute('data-highlighted');
          });

          await user.keyboard('[ArrowUp]');

          const lastItem = screen.getByRole('menuitem', { name: 'Delete' });
          await waitFor(() => {
            expect(lastItem).toHaveAttribute('data-highlighted');
          });
          expect(input).toHaveAttribute('aria-activedescendant', lastItem.id);

          await user.keyboard('[ArrowDown]');

          await waitFor(() => {
            expect(firstItem).toHaveAttribute('data-highlighted');
          });
          expect(input).toHaveAttribute('aria-activedescendant', firstItem.id);
        },
      );

      it('always highlights the first item when mounted inside an opened dialog', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, { props: { scenario: 'dialog-command-palette' } });

        await user.click(screen.getByRole('button', { name: 'Open palette' }));

        const input = await screen.findByRole('searchbox', { name: 'Search commands' });
        const firstItem = screen.getByRole('menuitem', { name: 'Linear' });
        await waitFor(() => {
          expect(firstItem).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', firstItem.id);
      });

      it('clears the automatic highlight when a typed query is cleared', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-open-2', autoHighlight: true },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await user.type(input, 'del');
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant');
        });

        await user.clear(input);

        await waitFor(() => {
          expect(input).not.toHaveAttribute('aria-activedescendant');
        });
        expect(screen.getByRole('menuitem', { name: 'Rename' })).not.toHaveAttribute(
          'data-highlighted',
        );
      });

      it('clears a navigated highlight when Clear is pressed', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-clear', autoHighlight: true },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await user.type(input, 'e');
        await user.keyboard('[ArrowDown]');
        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await waitFor(() => {
          expect(deleteItem).toHaveAttribute('data-highlighted');
        });

        await user.click(screen.getByLabelText('Clear filter'));

        await waitFor(() => {
          expect(input).not.toHaveAttribute('aria-activedescendant');
        });
        expect(deleteItem).not.toHaveAttribute('data-highlighted');
      });

      it('restores the first item when an always-highlighted query is cleared', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-open-2', autoHighlight: 'always' },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await user.type(input, 'del');
        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await waitFor(() => {
          expect(deleteItem).toHaveAttribute('data-highlighted');
        });

        await user.clear(input);

        const rename = screen.getByRole('menuitem', { name: 'Rename' });
        await waitFor(() => {
          expect(rename).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', rename.id);
      });

      it('clears the highlight when no items match', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-open-2', autoHighlight: true },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await user.type(input, 'missing');

        await waitFor(() => {
          expect(input).not.toHaveAttribute('aria-activedescendant');
        });
        expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
      });

      it('continues keyboard navigation from the automatic highlight and activates it', async () => {
        const user = userEvent.setup();
        const onDelete = vi.fn();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-activate', onDelete },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await user.type(input, 'd');
        await waitFor(() => {
          expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveAttribute(
            'data-highlighted',
          );
        });

        await user.keyboard('[ArrowDown][Enter]');

        expect(onDelete).toHaveBeenCalledTimes(1);
      });

      it('preserves navigation with an inline filter and a highlighted-item preview', async () => {
        const user = userEvent.setup();
        const onActivate = vi.fn();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'inline-filter-preview', onActivate },
        });

        const input = screen.getByRole('searchbox');
        await waitFor(() => expect(input).toHaveFocus());
        expect(screen.getByTestId('preview')).toHaveTextContent('Rename');

        await user.keyboard('[ArrowDown]');

        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Delete' }).id,
        );
        expect(screen.getByTestId('preview')).toHaveTextContent('Delete');

        await user.keyboard('[Enter]');

        expect(onActivate).toHaveBeenCalledTimes(1);
        expect(onActivate).toHaveBeenCalledWith('Delete');
      });

      it('preserves a pointer highlight when autoHighlight is "always"', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-always' },
        });

        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await user.hover(deleteItem);

        await waitFor(() => {
          expect(deleteItem).toHaveAttribute('data-highlighted');
        });

        await user.unhover(deleteItem);

        expect(deleteItem).toHaveAttribute('data-highlighted');
      });

      it('keeps the highlight when an item\'s text changes with autoHighlight="always"', async () => {
        const user = userEvent.setup();
        const view = render(MenuFilterRootPart1Host, {
          props: { scenario: 'dynamic-count', count: 1 },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        input.focus();
        await user.keyboard('[ArrowDown][ArrowDown]');

        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await waitFor(() => {
          expect(deleteItem).toHaveAttribute('data-highlighted');
        });

        flushSync(() => {
          view.rerender({ scenario: 'dynamic-count', count: 2 });
        });

        expect(screen.getByRole('menuitem', { name: 'Inbox (2)' })).toBeVisible();
        expect(deleteItem).toHaveAttribute('data-highlighted');
        expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
      });

      it('keeps the automatic highlight when typing moves it out from under the pointer', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'auto-highlight-open-2', autoHighlight: true },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        input.focus();
        await user.type(input, 'e');
        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await user.hover(deleteItem);
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
        });

        await user.keyboard('l');
        await waitFor(() => {
          expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
        });
        fireEvent.pointerLeave(deleteItem, { pointerType: 'mouse' });

        expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
      });

      it('supports a controlled query', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, { props: { scenario: 'controlled-query' } });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await user.type(input, 'del');

        const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
        await waitFor(() => {
          expect(deleteItem).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', deleteItem.id);
      });

      it('supports persistent always highlighting inside a filterable submenu', async () => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, { props: { scenario: 'submenu-auto-highlight-always' } });

        const input = screen.getByRole('searchbox', { name: 'Filter destinations' });
        const firstItem = screen.getByRole('menuitem', { name: 'Documents' });
        await waitFor(() => {
          expect(firstItem).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', firstItem.id);

        input.focus();
        await user.keyboard('[ArrowUp]');

        const lastItem = screen.getByRole('menuitem', { name: 'Downloads' });
        await waitFor(() => {
          expect(lastItem).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', lastItem.id);
      });
    });

    it('moves focus past the menu when tabbing from the input', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'tab-past-menu' } });

      const input = screen.getByRole<HTMLInputElement>('searchbox', {
        name: 'Filter actions',
      });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.tab();

      await waitFor(() => {
        expect(screen.getByTestId('after')).toHaveFocus();
      });
    });

    it('uses the configured locale for default matching', async () => {
      render(MenuFilterRootPart1Host, { props: { scenario: 'locale-tr' } });

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Istanbul' })).toBeVisible();
      });
    });

    it('keeps Home and End as caret keys until an item is highlighted', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'caret-rename' } });

      const input = screen.getByRole<HTMLInputElement>('searchbox', {
        name: 'Filter actions',
      });
      await user.click(input);
      input.setSelectionRange(3, 3);

      await user.keyboard('[Home]');
      expect(input.selectionStart).toBe(0);
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('[End]');
      expect(input.selectionStart).toBe(input.value.length);
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('keeps Home and End as caret keys while the input is empty', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'caret-empty' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.click(input);

      await user.keyboard('[End]');
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('[Home]');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('keeps the caret keys while a query is highlighted automatically', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'caret-auto' } });

      const input = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Filter actions' });
      await user.click(input);
      await user.keyboard('rem');
      const remove = screen.getByRole('menuitem', { name: 'Remove' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', remove.id);
      });

      await user.keyboard('[ArrowLeft]');
      expect(input.selectionStart).toBe(2);
      await user.keyboard('[Home]');
      expect(input.selectionStart).toBe(0);
      await user.keyboard('[ArrowRight]');
      expect(input.selectionStart).toBe(1);
      expect(input).toHaveAttribute('aria-activedescendant', remove.id);
    });

    it('keeps the caret keys after navigating to an item while the query is not empty', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'caret-nav' } });

      const input = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Filter actions' });
      await user.click(input);
      await user.keyboard('re[ArrowDown]');
      const rename = screen.getByRole('menuitem', { name: 'Rename' });
      expect(input).toHaveAttribute('aria-activedescendant', rename.id);

      await user.keyboard('[ArrowLeft]');
      expect(input.selectionStart).toBe(1);
      await user.keyboard('[End]');
      expect(input.selectionStart).toBe(2);
      expect(input).toHaveAttribute('aria-activedescendant', rename.id);
    });

    it('uses Home and End for list navigation after an item is highlighted', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'home-end-list' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      const items = screen.getAllByRole('menuitem');
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown][ArrowDown]');

      await user.keyboard('[Home]');
      expect(input).toHaveAttribute('aria-activedescendant', items[0]?.id);

      await user.keyboard('[End]');
      expect(input).toHaveAttribute('aria-activedescendant', items[2]?.id);
    });

    it('hides a group, label included, when the query filters out all of its items', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'hide-group' } });

      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'ren');
      await user.keyboard('[ArrowDown]');

      await waitFor(() => {
        expect(screen.getByTestId('file-group')).not.toBeVisible();
      });
      expect(screen.getByTestId('manage-group')).toBeVisible();
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();

      await user.clear(input);

      await waitFor(() => {
        expect(screen.getByTestId('file-group')).toBeVisible();
      });
    });

    it('closes a filterable submenu and moves focus to the next element when tabbing forward', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'tab-filterable-submenu' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      await user.keyboard('[ArrowDown][ArrowRight]');

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter sharing options' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      await user.tab();

      await waitFor(() => {
        expect(screen.getByTestId('after')).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter actions' })).toBe(null);
      });
    });

    it('closes a pointer-opened filterable submenu and moves focus forward when tabbing', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'tab-pointer-filterable-submenu' } });

      await user.click(screen.getByRole('button', { name: 'Actions' }));

      const submenuTrigger = await screen.findByRole('menuitem', { name: 'Share' });
      await user.click(submenuTrigger);

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter sharing options' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      await user.tab();

      await waitFor(() => {
        expect(screen.getByTestId('after')).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter actions' })).toBe(null);
      });
    });

    it('focuses a click-opened filterable submenu input so typing filters the submenu', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'click-filterable-submenu' } });

      await user.click(screen.getByRole('button', { name: 'Actions' }));

      const submenuTrigger = await screen.findByRole('menuitem', { name: 'Share' });
      await user.click(submenuTrigger);

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter sharing options' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      await user.keyboard('em');

      expect(submenuInput).toHaveValue('em');
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Link' })).toBe(null);
      });
      expect(screen.getByRole('menuitem', { name: 'Email' })).toBeVisible();
      expect(screen.getByRole('menuitem', { name: 'Share' })).toBeVisible();
      expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
    });

    it('uses dialog semantics for a filterable submenu', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'filterable-submenu-ordinary-parent' },
      });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });

      expect(submenuTrigger).toHaveAttribute('aria-haspopup', 'dialog');

      await user.hover(submenuTrigger);

      const popup = await screen.findByRole('dialog');
      expect(submenuTrigger).toHaveAttribute('aria-controls', popup.id);
      expect(popup).toHaveAttribute('aria-labelledby', submenuTrigger.id);
    });

    it('lets the ordinary parent menu own its main-axis navigation keys', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'filterable-submenu-ordinary-parent' },
      });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });

      submenuTrigger.focus();
      await user.keyboard('[ArrowUp]');

      expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
      expect(screen.queryByRole('dialog')).toBe(null);
    });

    it('keeps disabled parent items reachable during main-axis navigation', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'parent-nav-menu', loopFocus: true },
      });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });

      submenuTrigger.focus();
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitem', { name: 'Disabled' })).toHaveFocus();
    });

    it('wraps parent navigation when loopFocus is enabled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'parent-nav-menu', loopFocus: true, triggerLast: true },
      });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });

      submenuTrigger.focus();
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitem', { name: 'Disabled' })).toHaveFocus();
    });

    it('stops parent navigation at the boundary when loopFocus is disabled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'parent-nav-menu', loopFocus: false, triggerLast: true },
      });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });

      submenuTrigger.focus();
      await user.keyboard('[ArrowDown]');

      expect(submenuTrigger).toHaveFocus();
    });

    it('resets the input value once when the popup closes', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'reset-once-on-close', onValueChange },
      });

      const input = await screen.findByRole('searchbox', { name: 'Filter fruit' });
      await user.type(input, 'app');
      onValueChange.mockClear();

      await user.click(screen.getByRole('button', { name: 'Close' }));

      await waitFor(() => {
        expect(onValueChange).toHaveBeenCalledTimes(1);
      });
      expect(onValueChange.mock.calls[0]?.[0]).toBe('');
      expect(onValueChange.mock.calls[0]?.[1].reason).toBe('popup-close');
    });

    it('leaves the uncontrolled query and visible items unchanged when a change is canceled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'cancel-query-change' } });

      const input = await screen.findByRole('searchbox', { name: 'Filter fruit' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Apple' }).id,
        );
      });

      expect(input).toHaveValue('app');
      expect(screen.getByRole('menuitem', { name: 'Apple' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);

      await user.type(input, 'x', { skipClick: true });

      expect(input).toHaveValue('app');
      expect(screen.getByRole('menuitem', { name: 'Apple' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Apple' }).id,
      );

      await user.click(screen.getByLabelText('Clear filter'));

      expect(input).toHaveValue('app');
      expect(screen.getByRole('menuitem', { name: 'Apple' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Apple' }).id,
      );
    });

    it('clears a positional highlight when a controlled query replaces the visible item', async () => {
      const user = userEvent.setup();
      const onAppleClick = vi.fn();
      const view = render(MenuFilterRootPart1Host, {
        props: {
          scenario: 'controlled-replace-positional',
          controlledValue: 'ban',
          onAppleClick,
        },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Banana' }).id,
        );
      });

      flushSync(() => {
        view.rerender({
          scenario: 'controlled-replace-positional',
          controlledValue: 'app',
          onAppleClick,
        });
      });

      expect(screen.getByRole('menuitem', { name: 'Apple' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);
      expect(input).not.toHaveAttribute('aria-activedescendant');
      await user.keyboard('[Enter]');
      expect(onAppleClick).not.toHaveBeenCalled();
    });

    it('supports a detached trigger in a filterable menu', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'detached-trigger' } });

      const trigger = screen.getByRole('button', { name: 'Fruit' });
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

      await user.click(trigger);

      const popup = await screen.findByRole('dialog', { name: 'Fruit' });
      const list = screen.getByTestId('list');
      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });

      expect(trigger).toHaveAttribute('aria-controls', popup.id);
      expect(popup).toHaveAttribute('aria-labelledby', trigger.id);
      expect(list).toHaveAttribute('aria-labelledby', trigger.id);
      expect(screen.queryByRole('status')).toBe(null);

      await user.type(input, 'zz');

      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent('No fruit found');
      });
    });

    it('uses the id from a custom trigger render element for popup labelling', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'custom-trigger-render-id' } });

      await user.click(screen.getByRole('button', { name: 'Fruit' }));

      expect(await screen.findByRole('dialog')).toHaveAttribute(
        'aria-labelledby',
        'custom-trigger',
      );
      expect(screen.getByRole('menu')).toHaveAttribute('aria-labelledby', 'custom-trigger');
    });

    it('uses an explicit popup label instead of the trigger label', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'explicit-popup-label' } });

      await user.click(screen.getByRole('button', { name: 'Fruit' }));

      const popup = await screen.findByRole('dialog', { name: 'Available commands' });
      expect(popup).not.toHaveAttribute('aria-labelledby');
    });

    it('uses an explicit label from the popup render element', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'explicit-popup-render-label' } });

      await user.click(screen.getByRole('button', { name: 'Fruit' }));

      const popup = await screen.findByRole('dialog', { name: 'Available commands' });
      expect(popup).not.toHaveAttribute('aria-labelledby');
    });

    it('releases a popup id override when the prop is removed', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'release-popup-id' } });

      const trigger = screen.getByRole('button', { name: 'Fruit' });
      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('id', 'custom-popup');

      await user.click(screen.getByRole('button', { name: 'Remove id' }));

      await waitFor(() => {
        expect(popup).not.toHaveAttribute('id', 'custom-popup');
      });
      expect(trigger.getAttribute('aria-controls')).toBe(popup.id);
      expect(screen.getByRole('menuitem', { name: 'Apple' }).id).not.toBe('');
    });

    it('opens a virtually focused submenu with the keyboard', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'nested-filter-submenu-kb' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      await user.keyboard('[ArrowDown]');

      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

      await user.keyboard('[ArrowRight]');

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });
      expect(submenuInput).not.toHaveAttribute('data-highlighted');
      expect(submenuInput).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Documents' }).id,
      );
      expect(parentInput).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('[ArrowLeft]');

      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

      await user.keyboard('[ArrowDown]');

      const nextItem = screen.getByRole('menuitem', { name: 'Delete' });
      expect(parentInput).toHaveAttribute('aria-activedescendant', nextItem.id);
    });

    it.each([false, true])(
      'keeps cross-axis keys as caret keys while the submenu query is not empty (autoHighlight: %s)',
      async (autoHighlight) => {
        const user = userEvent.setup();
        render(MenuFilterRootPart1Host, {
          props: { scenario: 'nested-filter-submenu-caret', autoHighlight },
        });

        const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => {
          expect(parentInput).toHaveFocus();
        });

        await user.keyboard('[ArrowDown][ArrowRight]');

        const submenuInput = await screen.findByRole<HTMLInputElement>('searchbox', {
          name: 'Filter folders',
        });
        await waitFor(() => {
          expect(submenuInput).toHaveFocus();
        });

        await user.keyboard('doc');
        expect(submenuInput).toHaveValue('doc');

        await user.keyboard('[ArrowLeft]');

        expect(submenuInput).toHaveFocus();
        expect(submenuInput.selectionStart).toBe(2);
        expect(submenuInput).toHaveValue('doc');
      },
    );

    it('uses RTL cross-axis keys to enter and leave a filterable submenu', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'nested-filter-submenu-rtl' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      await user.keyboard('[ArrowDown][ArrowLeft]');

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      await user.keyboard('[ArrowRight]');

      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter folders' })).toBe(null);
      });
      expect(parentInput).toHaveFocus();
      expect(parentInput).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Move to folder' }).id,
      );
    });

    it('returns virtual focus to the parent input on Escape and resumes filtering', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'nested-filter-submenu-escape' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      await user.keyboard('[ArrowDown][ArrowRight]');

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      await user.keyboard('[Escape]');

      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

      await user.type(parentInput, 'ren');

      expect(parentInput).toHaveValue('ren');
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Move to folder' })).toBe(null);
    });

    it('does not reclaim focus when a controlled submenu closes after focus moves outside', async () => {
      const user = userEvent.setup();
      const view = render(MenuFilterRootPart1Host, {
        props: { scenario: 'controlled-submenu-outside-focus', submenuOpen: false },
      });

      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
      });
      await user.keyboard('[ArrowDown][ArrowRight]');
      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter folders' })).toHaveFocus();
      });

      const outside = screen.getByRole('button', { name: 'Outside' });
      outside.focus();
      flushSync(() => {
        view.rerender({ scenario: 'controlled-submenu-outside-focus', submenuOpen: false });
      });

      await waitFor(() => {
        expect(outside).toHaveFocus();
      });
    });

    it('opens a submenu from a filterable submenu input', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'submenu-from-filterable-submenu' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      await user.keyboard('[ArrowDown][ArrowRight]');

      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      const nestedTrigger = screen.getByRole('menuitem', { name: 'More folders' });
      expect(submenuInput).toHaveAttribute('aria-activedescendant', nestedTrigger.id);

      await user.keyboard('[ArrowRight]');

      const nestedItem = await screen.findByRole('menuitem', { name: 'Archive' });
      await waitFor(() => {
        expect(nestedItem).toHaveFocus();
      });

      await user.keyboard('[ArrowLeft]');

      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });
      await waitFor(() => {
        expect(submenuInput).toHaveAttribute('aria-activedescendant', nestedTrigger.id);
      });

      await user.keyboard('[ArrowLeft]');

      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      await waitFor(() => {
        expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);
      });
    });

    it('opens a virtually focused submenu with Enter from the input', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'submenu-enter-key' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Share' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);
      });

      await user.keyboard('[Enter]');

      const submenuInput = screen.getByRole('searchbox', { name: 'Filter sharing options' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });
      expect(parentInput).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('[ArrowLeft]');

      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

      await user.keyboard('[ArrowDown]');

      const nextItem = screen.getByRole('menuitem', { name: 'Delete' });
      expect(parentInput).toHaveAttribute('aria-activedescendant', nextItem.id);
    });

    it('does not reopen a stale submenu with a cross-axis key', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'stale-submenu-cross-axis' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('[ArrowDown][ArrowDown][ArrowRight]');
      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter sharing options' })).toHaveFocus();
      });

      await user.keyboard('[Escape]');
      const shareTrigger = screen.getByRole('menuitem', { name: 'Share' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).toHaveAttribute('aria-activedescendant', shareTrigger.id);

      await user.keyboard('[ArrowUp]');
      const item = screen.getByRole('menuitem', { name: 'Rename' });
      expect(input).toHaveFocus();
      expect(input).toHaveAttribute('aria-activedescendant', item.id);

      await user.keyboard('[ArrowRight]');
      expect(screen.queryByRole('searchbox', { name: 'Filter sharing options' })).toBe(null);

      await user.keyboard('[ArrowDown][ArrowDown][ArrowRight]');
      expect(screen.queryByRole('searchbox', { name: 'Filter sharing options' })).toBe(null);
      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter export options' })).toHaveFocus();
      });
    });

    it('closes a hover-opened submenu from a virtually focused parent', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'hover-submenu-close-virtual' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await user.hover(submenuTrigger);

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

      await user.keyboard('[ArrowLeft]');

      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter folders' })).toBe(null);
      });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);
    });

    it('focuses the first item when entering a hover-opened submenu from a filterable menu', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'hover-plain-submenu-enter' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await user.hover(submenuTrigger);

      const firstItem = await screen.findByRole('menuitem', { name: 'Documents' });
      await waitSingleFrame();
      expect(parentInput).toHaveFocus();

      await user.keyboard('[ArrowRight]');

      await waitFor(() => {
        expect(firstItem).toHaveFocus();
      });
    });

    it('filters items and selects the active item while focus remains on the input', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'filter-and-select', onClick },
      });

      const trigger = screen.getByRole('button', { name: 'Fruit' });
      await user.click(trigger);

      const popup = await screen.findByRole('dialog');
      const list = screen.getByTestId('list');
      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });

      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      expect(popup).toContainElement(list);

      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      const firstItem = screen.getByText('Apple');
      expect(firstItem).not.toHaveAttribute('data-highlighted');
      expect(input).not.toHaveAttribute('aria-activedescendant');

      await waitFor(() => {
        expect(screen.getByText('Apple')).toHaveAttribute('tabindex', '-1');
      });
      await waitFor(() => {
        expect(screen.getByText('Banana')).toHaveAttribute('tabindex', '-1');
      });

      await user.type(input, 'ban');

      expect(screen.queryByRole('menuitem', { name: 'Apple' })).toBe(null);
      expect(screen.getByText('Banana')).toBeVisible();

      Object.defineProperty(list, 'scrollTo', {
        configurable: true,
        value: vi.fn(),
      });

      await user.keyboard('{ArrowDown}');

      expect(input).toHaveFocus();
      const activeItem = screen.getByRole('menuitem', { name: 'Banana' });
      expect(activeItem).toHaveAttribute('data-highlighted', '');
      expect(activeItem).toHaveAttribute('tabindex', '-1');
      expect(input).toHaveAttribute('aria-activedescendant', activeItem.id);
      expect(popup).not.toHaveAttribute('aria-activedescendant');

      await user.keyboard('{Enter}');

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('does not activate the highlighted item when Enter commits an IME composition', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'ime-enter', onClick },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );

      fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, which: 229 });

      expect(onClick).not.toHaveBeenCalled();
    });

    it('does not forward submenu navigation keys while composing text', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'ime-submenu-nav' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');

      fireEvent.keyDown(input, {
        key: 'ArrowRight',
        keyCode: 229,
        which: 229,
      });

      expect(screen.queryByRole('searchbox', { name: 'Filter folders' })).toBe(null);
    });

    it('disables filter controls when the root is disabled', async () => {
      render(MenuFilterRootPart1Host, { props: { scenario: 'disabled-root' } });

      expect(screen.getByRole('searchbox', { name: 'Filter fruit' })).toBeDisabled();
      expect(screen.getByLabelText('Clear filter')).toBeDisabled();
    });

    it('uses an updated custom filter function', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'updated-custom-filter' } });

      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
      await user.click(input);
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitem', { name: 'Apple' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Change filter' }));
      await user.click(input);
      await user.keyboard('[ArrowDown]');

      expect(screen.queryByRole('menuitem', { name: 'Apple' })).toBe(null);
      expect(screen.getByRole('menuitem', { name: 'Banana' })).toBeVisible();
    });

    it('filters a non-filterable submenu trigger from a filterable parent', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'filter-non-filterable-submenu-trigger' },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'rename');
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Move to folder' })).toBe(null);
    });

    it('keeps a submenu trigger visible when the query matches its label', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'filter-non-filterable-submenu-trigger' },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'move');

      expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      expect(screen.getByRole('menuitem', { name: 'Move to folder' })).toBeVisible();
    });

    it('matches a submenu trigger on its label', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'filter-submenu-trigger-label' },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'directory');

      expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      expect(screen.getByRole('menuitem', { name: 'Move to folder' })).toBeVisible();
    });

    it('filters a Menu.SubmenuTrigger used inside a plain submenu root', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'filter-plain-submenu-trigger' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'rename');

      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Move to folder' })).toBe(null);

      await user.clear(input);
      await user.type(input, 'move');

      expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      expect(screen.getByRole('menuitem', { name: 'Move to folder' })).toBeVisible();
    });

    it('keeps plain menu items and submenu triggers out of the tab order in a filterable list', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'tab-order-plain-and-submenu' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      input.focus();
      await user.keyboard('[ArrowDown][ArrowDown]');

      const plainItem = screen.getByRole('menuitem', { name: 'Plain item' });
      expect(plainItem).toHaveAttribute('tabindex', '-1');
      expect(plainItem).not.toHaveAttribute('aria-expanded');
      const submenuTrigger = screen.getByRole('menuitem', { name: 'More folders' });
      expect(submenuTrigger).toHaveAttribute('tabindex', '-1');
      expect(submenuTrigger).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveFocus();
    });

    it('retains the parent highlight when a submenu opens from a pointer', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'retain-parent-highlight-pointer' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await user.hover(submenuTrigger);

      await screen.findByRole('searchbox', { name: 'Filter folders' });
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);
    });

    it('closes the submenu when the query filters out its trigger', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'close-submenu-when-filtered-out' } });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });

      await user.hover(screen.getByRole('menuitem', { name: 'Move to folder' }));
      await screen.findByRole('searchbox', { name: 'Filter folders' });

      await user.type(parentInput, 'rename');

      expect(screen.queryByRole('menuitem', { name: 'Move to folder' })).toBe(null);
      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter folders' })).toBe(null);
      });
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    });

    it('keeps an open submenu trigger mounted when its filter close is canceled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, {
        props: { scenario: 'keep-submenu-trigger-when-cancel-close' },
      });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await screen.findByRole('searchbox', { name: 'Filter folders' });

      await user.type(parentInput, 'zzz');

      expect(parentInput).toHaveValue('zzz');
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      });

      expect(screen.getByRole('menuitem', { name: 'Move to folder' })).toBeVisible();
      expect(screen.getByRole('searchbox', { name: 'Filter folders' })).toBeVisible();
    });

    it('filters each menu item variant without changing its role', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'filter-item-variants' } });

      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitemcheckbox', { name: 'Banana' })).not.toHaveAttribute(
        'aria-expanded',
      );
      expect(screen.queryByRole('menuitem', { name: 'Apple' })).toBe(null);

      await user.clear(input);
      await user.type(input, 'cherry');
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitemradio', { name: 'Cherry' })).not.toHaveAttribute(
        'aria-expanded',
      );
      expect(screen.queryByRole('menuitemcheckbox', { name: 'Banana' })).toBe(null);

      await user.clear(input);
      await user.type(input, 'date');
      await user.keyboard('[ArrowDown]');

      expect(screen.getByRole('menuitem', { name: 'Date' })).not.toHaveAttribute('aria-expanded');
      expect(screen.queryByRole('menuitemradio', { name: 'Cherry' })).toBe(null);
    });

    it('preserves uncontrolled checkbox state while the item is filtered out', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart1Host, { props: { scenario: 'preserve-uncontrolled-checkbox' } });

      const input = screen.getByRole('searchbox', { name: 'Filter settings' });
      const checkbox = screen.getByRole('menuitemcheckbox', { name: 'Show details' });
      await user.click(checkbox);
      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      await user.type(input, 'rename');
      expect(screen.queryByRole('menuitemcheckbox', { name: 'Show details' })).toBe(null);

      await user.clear(input);
      expect(screen.getByRole('menuitemcheckbox', { name: 'Show details' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
    });
  });
});
