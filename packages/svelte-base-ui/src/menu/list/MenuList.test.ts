import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuListHost from '../__fixtures__/MenuListHost.svelte';

describe('<Menu.List />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.List, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  it('takes the menu role and label from the popup', async () => {
    const user = userEvent.setup();
    render(MenuListHost, { props: { scenario: 'plain' } });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);

    const list = await screen.findByTestId('list');
    expect(list).toHaveAttribute('role', 'menu');
    expect(list).toHaveAttribute('aria-labelledby', trigger.id);
    expect(screen.getByTestId('popup')).toHaveAttribute('role', 'presentation');
    expect(screen.getByTestId('popup')).not.toHaveAttribute('aria-labelledby');
    expect(trigger).toHaveAttribute('aria-controls', list.id);
  });

  it('updates the trigger when the open list changes its id', async () => {
    const user = userEvent.setup();
    const { rerender } = render(MenuListHost, {
      props: { scenario: 'plain', listId: 'old-list' },
    });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    await screen.findByTestId('list');
    expect(trigger).toHaveAttribute('aria-controls', 'old-list');

    await rerender({ scenario: 'plain', listId: 'new-list' });
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-controls', 'new-list');
    });
  });

  it('renders the orientation on the list', async () => {
    const user = userEvent.setup();
    render(MenuListHost, { props: { scenario: 'plain', orientation: 'horizontal' } });

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    const list = await screen.findByTestId('list');
    expect(list).toHaveAttribute('aria-orientation', 'horizontal');
    expect(screen.getByTestId('popup')).not.toHaveAttribute('aria-orientation');
  });

  it('navigates the items with the keyboard', async () => {
    const user = userEvent.setup();
    render(MenuListHost, { props: { scenario: 'plain' } });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await tick();
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByTestId('item-2')).toHaveFocus();
    });
  });

  it('focuses the list rather than the presentational popup on a pointer open', async () => {
    const user = userEvent.setup();
    render(MenuListHost, { props: { scenario: 'plain' } });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    fireEvent.mouseDown(trigger, { detail: 1 });
    fireEvent.click(trigger, { detail: 1 });

    const list = await screen.findByTestId('list');
    await waitFor(() => {
      expect(list).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByTestId('item-1')).toHaveFocus();
    });
  });

  it('does not point an inactive trigger at the list', async () => {
    const user = userEvent.setup();
    render(MenuListHost, { props: { scenario: 'two-triggers' } });

    const first = screen.getByRole('button', { name: 'First' });
    const second = screen.getByRole('button', { name: 'Second' });

    await user.click(first);

    const list = await screen.findByTestId('list');
    expect(first).toHaveAttribute('aria-controls', list.id);
    expect(second).not.toHaveAttribute('aria-controls');
  });

  describe('in a filterable menu', () => {
    it('replays keys from an item that holds real focus and activates on Enter', async () => {
      const user = userEvent.setup();
      const onItemClick = vi.fn();
      render(MenuListHost, { props: { scenario: 'filter-basic', onItemClick } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('{ArrowDown}');
      const rename = screen.getByRole('menuitem', { name: 'Rename' });
      const del = screen.getByRole('menuitem', { name: 'Delete' });
      expect(input).toHaveAttribute('aria-activedescendant', rename.id);

      rename.focus();
      await tick();
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', del.id);
      });
      expect(input).toHaveFocus();

      del.focus();
      await tick();
      await user.keyboard('{Enter}');

      expect(onItemClick).toHaveBeenCalledTimes(1);
      expect(input).toHaveValue('');
    });

    it('clears the highlight when focus returns to the input from an item', async () => {
      const user = userEvent.setup();
      render(MenuListHost, { props: { scenario: 'filter-basic' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('{ArrowDown}');
      const rename = screen.getByRole('menuitem', { name: 'Rename' });
      expect(input).toHaveAttribute('aria-activedescendant', rename.id);

      rename.focus();
      await tick();
      input.focus();
      await tick();

      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(rename).not.toHaveAttribute('data-highlighted');
    });

    it('keeps the highlight when focus returns to the input with autoHighlight="always"', async () => {
      render(MenuListHost, { props: { scenario: 'filter-basic', autoHighlight: 'always' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      const rename = screen.getByRole('menuitem', { name: 'Rename' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', rename.id);
      });

      rename.focus();
      await tick();
      input.focus();
      await tick();

      expect(input).toHaveAttribute('aria-activedescendant', rename.id);
    });

    it('keeps virtual focus on the input without making the list tabbable', async () => {
      const user = userEvent.setup();
      render(MenuListHost, { props: { scenario: 'filter-fruit' } });

      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
      const list = screen.getByTestId('list');
      const apple = screen.getByRole('menuitem', { name: 'Apple' });

      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(list).not.toHaveAttribute('aria-hidden');
      expect(list).toHaveAttribute('tabindex', '-1');
      expect(apple).toHaveAttribute('tabindex', '-1');
      expect(apple).not.toHaveAttribute('aria-expanded');

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', apple.id);
      });
      expect(input).toHaveFocus();
    });

    describe('keys on a focused list', () => {
      function focusList(list: HTMLElement) {
        screen.getByRole('searchbox', { name: 'Filter fruit' }).blur();
        list.focus();
      }

      it('replays navigation keys on the input instead of scrolling', async () => {
        render(MenuListHost, { props: { scenario: 'filter-fruit' } });

        const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
        const list = screen.getByTestId('list');
        const apple = screen.getByRole('menuitem', { name: 'Apple' });

        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        focusList(list);
        await tick();
        expect(list).toHaveFocus();

        const scrolls = await fireEvent.keyDown(list, { key: 'ArrowDown' });
        expect(scrolls).toBe(false);
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', apple.id);
        });
        expect(input).toHaveFocus();
      });

      it('commits the highlighted item when Enter lands on the list', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        render(MenuListHost, { props: { scenario: 'filter-fruit', onItemClick } });

        const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
        const list = screen.getByTestId('list');
        const apple = screen.getByRole('menuitem', { name: 'Apple' });

        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', apple.id);
        });

        focusList(list);
        await tick();
        await fireEvent.keyDown(list, { key: 'Enter' });

        expect(onItemClick).toHaveBeenCalledTimes(1);
      });

      it('still closes the menu with Escape', async () => {
        render(MenuListHost, { props: { scenario: 'filter-fruit' } });

        const list = screen.getByTestId('list');
        await waitFor(() => {
          expect(screen.getByRole('searchbox', { name: 'Filter fruit' })).toHaveFocus();
        });
        focusList(list);
        await tick();
        await fireEvent.keyDown(list, { key: 'Escape' });

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
      });

      it('hands typing keys back to the input', async () => {
        render(MenuListHost, { props: { scenario: 'filter-fruit' } });

        const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
        const list = screen.getByTestId('list');

        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        focusList(list);
        await tick();

        const types = await fireEvent.keyDown(list, { key: 'z' });
        expect(types).toBe(true);
        expect(input).toHaveFocus();
      });
    });

    describe('filterable menu list semantics', () => {
      it('reads an item id when navigating to it', async () => {
        const user = userEvent.setup();
        const { rerender } = render(MenuListHost, {
          props: { scenario: 'filter-semantics', secondId: 'old-id' },
        });
        const input = screen.getByRole('searchbox');
        await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', 'first-item'));
        await waitFor(() => expect(input).toHaveFocus());
        await rerender({ scenario: 'filter-semantics', secondId: 'new-id' });
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', 'new-id'));
      });

      it('exposes horizontal navigation on the menu instead of the dialog', async () => {
        const user = userEvent.setup();
        render(MenuListHost, {
          props: {
            scenario: 'filter-semantics',
            orientation: 'horizontal',
            secondId: 'second-item',
          },
        });
        const input = screen.getByRole('searchbox');
        expect(screen.getByRole('menu')).toHaveAttribute('aria-orientation', 'horizontal');
        expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-orientation');
        await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', 'first-item'));
        await waitFor(() => expect(input).toHaveFocus());
        await user.keyboard('{ArrowRight}');
        expect(input).toHaveAttribute('aria-activedescendant', 'second-item');
      });

      describe('horizontal list without autoHighlight', () => {
        it('enters the results with the vertical arrows after typing', async () => {
          const user = userEvent.setup();
          render(MenuListHost, { props: { scenario: 'filter-horizontal', defaultOpen: true } });
          const input = screen.getByRole('searchbox', { name: 'Filter actions' });
          await waitFor(() => expect(input).toHaveFocus());

          await user.type(input, 'p');
          await waitFor(() => expect(screen.queryByText('Beta')).toBe(null));

          await user.keyboard('{ArrowLeft}');
          expect(input).not.toHaveAttribute('aria-activedescendant');

          await user.keyboard('{ArrowDown}');
          expect(input).toHaveAttribute('aria-activedescendant', 'alpha');
          await user.keyboard('{ArrowRight}');
          expect(input).toHaveAttribute('aria-activedescendant', 'apple');
          await user.keyboard('{ArrowLeft}');
          expect(input).toHaveAttribute('aria-activedescendant', 'alpha');
        });

        it('enters the results from the end with ArrowUp', async () => {
          const user = userEvent.setup();
          render(MenuListHost, { props: { scenario: 'filter-horizontal', defaultOpen: true } });
          const input = screen.getByRole('searchbox', { name: 'Filter actions' });
          await waitFor(() => expect(input).toHaveFocus());

          await user.keyboard('{ArrowUp}');
          expect(input).toHaveAttribute('aria-activedescendant', 'beta');
        });

        it('highlights the first item when opened from the trigger with ArrowDown', async () => {
          const user = userEvent.setup();
          render(MenuListHost, { props: { scenario: 'filter-horizontal', defaultOpen: false } });
          const trigger = screen.getByRole('button', { name: 'Actions' });
          trigger.focus();
          await tick();

          await user.keyboard('{ArrowDown}');

          const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
          await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', 'alpha'));
        });
      });
    });
  });

  it('enters the list from the end with ArrowUp after a pointer open without looping', async () => {
    const user = userEvent.setup();
    render(MenuListHost, { props: { scenario: 'plain', loopFocus: false } });

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const list = await screen.findByTestId('list');
    await waitFor(() => {
      expect(list).toHaveFocus();
    });

    await user.keyboard('{ArrowUp}');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
    });
  });
});
