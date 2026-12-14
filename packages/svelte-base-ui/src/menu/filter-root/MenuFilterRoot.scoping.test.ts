import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

function isHiddenFromAssistiveTechnology(element: Element) {
  return element.closest('[aria-hidden="true"], [inert]') !== null;
}

describe('<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> (scoping)', () => {
  it('makes the menu filterable', () => {
    render(MenuFilterBatchCHost, { scenario: 'scoping-basic' });

    expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
    const popup = screen.getByRole('dialog', { name: 'Actions' });
    expect(popup).toContainElement(screen.getByRole('searchbox', { name: 'Filter actions' }));
    expect(popup).toContainElement(screen.getByRole('menu'));
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
  });

  it('filters items by text and shows the empty state', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'scoping-basic' });
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });

    input.focus();
    await tick();
    await user.type(input, 'del');

    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
    });
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
    expect(screen.queryByRole('status')).toBe(null);

    await user.clear(input);
    await user.type(input, 'zzz');

    await waitFor(() => {
      expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
    });
    expect(screen.getByRole('status')).toHaveTextContent('No results');
  });

  it('navigates the list from the input with aria-activedescendant', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn();
    render(MenuFilterBatchCHost, { scenario: 'scoping-basic', onItemClick });
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });

    input.focus();
    await tick();
    await user.keyboard('{ArrowDown}');

    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    expect(input).toHaveAttribute('aria-activedescendant', rename.id);
    expect(input).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('supports a controlled query', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(MenuFilterBatchCHost, {
      scenario: 'scoping-basic',
      filterValue: 'dup',
      onValueChange,
    });
    const input = screen.getByRole('searchbox', { name: 'Filter actions' });

    expect(input).toHaveValue('dup');
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toBeVisible();

    input.focus();
    await tick();
    await user.type(input, 'x');
    expect(onValueChange).toHaveBeenCalledWith('dupx', expect.anything());
    expect(input).toHaveValue('dup');
  });

  it('leaves a plain menu untouched', () => {
    render(MenuFilterBatchCHost, { scenario: 'scoping-plain' });

    expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
    expect(screen.getByRole('menu')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBe(null);
  });

  it('throws when a filter part is rendered in a plain menu', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenuFilterBatchCHost, { scenario: 'scoping-throw-plain' })).toThrow(
        'Base UI: <Menu.Input> must be placed in a menu wrapped in <Menu.FilterProvider>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('throws when a filter part is rendered in a plain submenu of a filterable menu', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        render(MenuFilterBatchCHost, { scenario: 'scoping-throw-plain-submenu' }),
      ).toThrow(
        'Base UI: <Menu.Input> must be placed in a menu wrapped in <Menu.FilterProvider>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('does not extend to a plain submenu inside the filterable menu', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'scoping-plain-submenu' });

    const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to' });
    expect(submenuTrigger).toHaveAttribute('aria-haspopup', 'menu');

    await user.click(submenuTrigger);

    const submenu = await screen.findByRole('menu', { name: 'Move to' });
    expect(submenu).toBeVisible();
    expect(screen.getAllByRole('searchbox')).toHaveLength(1);

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    input.focus();
    await tick();
    await user.type(input, 'ren');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Move to' })).toBe(null);
    });
  });

  it('filters a submenu that uses FilterProvider', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'scoping-filter-submenu' });

    const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to' });
    expect(submenuTrigger).toHaveAttribute('aria-haspopup', 'dialog');

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    input.focus();
    await tick();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', submenuTrigger.id);

    await user.keyboard('{ArrowRight}');

    const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
    await waitFor(() => {
      expect(submenuInput).toHaveFocus();
    });
    await user.type(submenuInput, 'arch');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Projects' })).toBe(null);
    });
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
  });

  it('filters a submenu of a plain menu', () => {
    render(MenuFilterBatchCHost, { scenario: 'scoping-filter-submenu-of-plain' });

    expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
    expect(screen.getByRole('menuitem', { name: 'Move to' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
    expect(screen.getByRole('dialog', { name: 'Move to' })).toContainElement(
      screen.getByRole('searchbox', { name: 'Filter folders' }),
    );
  });

  it('announces a dialog from a detached trigger attached to a filterable root', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'scoping-detached' });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
    });
  });

  it('enters and leaves a plain submenu with the cross-axis keys from the input', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchCHost, { scenario: 'scoping-enter-leave-plain-submenu' });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });
    await user.keyboard('{ArrowDown}{ArrowDown}');
    const trigger = screen.getByRole('menuitem', { name: 'Share' });
    expect(input).toHaveAttribute('aria-activedescendant', trigger.id);

    await user.keyboard('{ArrowRight}');
    const email = await screen.findByRole('menuitem', { name: 'Email' });
    await waitFor(() => {
      expect(email).toHaveFocus();
    });
    expect(trigger).not.toHaveAttribute('data-highlighted');
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Copy link' })).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    await waitFor(() => {
      expect(screen.queryByTestId('submenu')).toBe(null);
    });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-activedescendant', trigger.id);
  });

  describe('trigger key relay', () => {
    async function openByHover(user: ReturnType<typeof userEvent.setup>) {
      const trigger = screen.getByRole('button', { name: 'Actions' });
      trigger.focus();
      await tick();
      await user.hover(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      expect(trigger).toHaveFocus();
      return { trigger, input };
    }

    it('moves ArrowDown from the trigger into the input and highlights the first item', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'scoping-hover-relay' });
      const { input } = await openByHover(user);

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Rename' }).id,
        );
      });
    });

    it('moves a typed character from the trigger into the input', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'scoping-hover-relay' });
      const { input } = await openByHover(user);

      await user.keyboard('r');

      await waitFor(() => {
        expect(input).toHaveFocus();
      });
    });

    it('keeps focus on the trigger for modified keys and cross-axis arrows', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'scoping-hover-relay' });
      const { trigger, input } = await openByHover(user);

      await user.keyboard('{Control>}r{/Control}');
      expect(trigger).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(trigger).toHaveFocus();
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('lets a consumer onkeydown cancel the relay', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, {
        scenario: 'scoping-hover-relay',
        onTriggerKeyDown: (event: any) => {
          if (event.key === 'ArrowDown') {
            event.preventBaseUIHandler();
          }
        },
      });
      const { trigger } = await openByHover(user);

      await user.keyboard('{ArrowDown}');
      expect(trigger).toHaveFocus();
    });
  });

  describe('development warnings', () => {
    it('warns when a filterable menu opens without an input', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        render(MenuFilterBatchCHost, { scenario: 'scoping-warn-no-input' });
        expect(warnSpy).toHaveBeenCalled();
        expect(warnSpy.mock.calls[0]?.[0]).toContain('opened without a <Menu.Input>');
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('does not warn for a filterable menu with an input and a detached trigger', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        render(MenuFilterBatchCHost, { scenario: 'scoping-no-warn-detached' });
        expect(warnSpy).not.toHaveBeenCalled();
      } finally {
        warnSpy.mockRestore();
      }
    });
  });

  describe('prop: onItemHighlighted', () => {
    it('reports keyboard highlights while the input keeps focus', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuFilterBatchCHost, { scenario: 'scoping-highlight-cb', onItemHighlighted });
      const input = screen.getByRole('searchbox', { name: 'Filter actions' });

      input.focus();
      await tick();
      await user.keyboard('{ArrowDown}{ArrowDown}');

      const remove = screen.getByRole('menuitem', { name: 'Delete' });
      expect(input).toHaveFocus();
      expect(onItemHighlighted).toHaveBeenCalledTimes(2);
      expect(onItemHighlighted).toHaveBeenLastCalledWith(remove, {
        reason: 'keyboard',
        label: 'Remove',
        event: expect.any(Event),
      });
    });

    it('reports the auto-highlighted item as a programmatic change', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuFilterBatchCHost, {
        scenario: 'scoping-highlight-cb',
        autoHighlight: true,
        onItemHighlighted,
      });
      const input = screen.getByRole('searchbox', { name: 'Filter actions' });

      input.focus();
      await tick();
      await user.type(input, 'dup');

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledTimes(1);
      });
      expect(onItemHighlighted).toHaveBeenCalledWith(
        screen.getByRole('menuitem', { name: 'Duplicate' }),
        { reason: 'none', label: 'Duplicate', event: expect.any(Event) },
      );

      await user.type(input, 'zzz');

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledTimes(2);
      });
      expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, {
        reason: 'none',
        label: undefined,
        event: expect.any(Event),
      });
    });

    it('does not report the item that takes the highlighted index when an item is inserted', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      const { rerender } = render(MenuFilterBatchCHost, {
        scenario: 'scoping-insert',
        inserted: false,
        onItemHighlighted,
      });
      const input = screen.getByRole('searchbox', { name: 'Filter actions' });

      input.focus();
      await tick();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(onItemHighlighted).toHaveBeenLastCalledWith(
        screen.getByRole('menuitem', { name: 'Delete' }),
        expect.anything(),
      );
      onItemHighlighted.mockClear();

      await rerender({ scenario: 'scoping-insert', inserted: true, onItemHighlighted });

      expect(onItemHighlighted.mock.calls.map(([item]) => item?.textContent)).toEqual([undefined]);
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('keeps the highlight when an item the query filters out is appended', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      const { rerender } = render(MenuFilterBatchCHost, {
        scenario: 'scoping-append',
        appended: false,
        onItemHighlighted,
      });
      const input = screen.getByRole('searchbox', { name: 'Filter reports' });

      await user.type(input, 'rep');
      await user.keyboard('{ArrowDown}{ArrowDown}');
      const reportB = screen.getByRole('menuitem', { name: 'Report B' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', reportB.id);
      });
      onItemHighlighted.mockClear();

      await rerender({ scenario: 'scoping-append', appended: true, onItemHighlighted });

      expect(screen.queryByRole('menuitem', { name: 'Zebra' })).toBe(null);
      expect(input).toHaveAttribute('aria-activedescendant', reportB.id);
      expect(onItemHighlighted).not.toHaveBeenCalled();
    });

    it('keeps the highlight when an item is appended after reopening from a filtered session', async () => {
      const user = userEvent.setup();
      const { rerender } = render(MenuFilterBatchCHost, {
        scenario: 'scoping-reopen-append',
        appended: false,
      });
      const trigger = screen.getByRole('button', { name: 'Actions' });

      trigger.focus();
      await tick();
      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
      });
      await user.keyboard('sav{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter actions' })).toBe(null);
      });
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });

      await user.keyboard('{Enter}');
      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('{ArrowDown}');
      const saveAs = screen.getByRole('menuitem', { name: 'Save as' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', saveAs.id);
      });

      await rerender({ scenario: 'scoping-reopen-append', appended: true });

      expect(screen.getByRole('menuitem', { name: 'Recent' })).toBeVisible();
      expect(input).toHaveAttribute('aria-activedescendant', saveAs.id);
    });
  });

  describe('independent menu focus inside a filterable menu', () => {
    it('returns to its own trigger on Shift+Tab', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchCHost, { scenario: 'scoping-independent-menu' });

      screen.getByRole('menuitem', { name: 'Independent action' }).focus();
      await tick();
      await user.keyboard('{Shift>}{Tab}{/Shift}');
      await waitFor(() =>
        expect(screen.queryByRole('menuitem', { name: 'Independent action' })).toBe(null),
      );
      await waitFor(() => expect(screen.getByRole('button', { name: 'Independent' })).toHaveFocus());
    });

    describe('focus navigation', () => {
      it('does not trap a hover-opened popup', async () => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, { scenario: 'scoping-open-method', openOnHover: true });

        await user.hover(screen.getByRole('button', { name: 'Actions' }));
        await screen.findByTestId('popup');

        expect(isHiddenFromAssistiveTechnology(screen.getByTestId('after'))).toBe(false);
      });

      it('does not trap a popup opened by an assistive technology click', async () => {
        render(MenuFilterBatchCHost, { scenario: 'scoping-open-method' });

        const trigger = screen.getByRole('button', { name: 'Actions' });
        fireEvent.pointerDown(trigger, { pointerType: '' });
        fireEvent.mouseDown(trigger);
        fireEvent.click(trigger, { detail: 1 });
        await screen.findByTestId('popup');

        expect(isHiddenFromAssistiveTechnology(screen.getByTestId('after'))).toBe(false);
      });

      it('lets Tab leave a modal filterable popup and closes it', async () => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, { scenario: 'scoping-focus-menu' });
        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });

        expect(isHiddenFromAssistiveTechnology(screen.getByTestId('after'))).toBe(false);

        await user.tab();
        await waitFor(() => {
          expect(screen.getByTestId('after')).toHaveFocus();
        });
        await waitFor(() => {
          expect(screen.queryByRole('menu')).toBe(null);
        });
      });

      it('skips Clear when tabbing out of the popup', async () => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, { scenario: 'scoping-focus-menu', defaultValue: 're' });
        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        expect(screen.getByLabelText('Clear query')).toHaveAttribute('tabindex', '-1');

        await user.tab();
        await waitFor(() => {
          expect(screen.getByTestId('after')).toHaveFocus();
        });
        await waitFor(() => {
          expect(screen.queryByRole('menu')).toBe(null);
        });
      });

      it('closes the popup with Escape and returns focus to the trigger', async () => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, { scenario: 'scoping-focus-menu' });
        await waitFor(() => {
          expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
        });

        await user.keyboard('{Escape}');

        await waitFor(() => {
          expect(screen.queryByRole('menu')).toBe(null);
        });
        await waitFor(() => {
          expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
        });
      });

      it('lets Tab leave the popup with modal={false}', async () => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, { scenario: 'scoping-focus-menu', modal: false });
        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });

        expect(isHiddenFromAssistiveTechnology(screen.getByTestId('after'))).toBe(false);

        await user.tab();
        await waitFor(() => {
          expect(screen.getByTestId('after')).toHaveFocus();
        });
      });

      it('leaves a filterable submenu accessible inside its parent', async () => {
        const user = userEvent.setup();
        render(MenuFilterBatchCHost, { scenario: 'scoping-focus-menu', withSubmenu: true });
        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');

        const submenuInput = await screen.findByRole('searchbox', { name: 'Filter more' });
        await waitFor(() => {
          expect(submenuInput).toHaveFocus();
        });
        expect(isHiddenFromAssistiveTechnology(screen.getByTestId('submenu-popup'))).toBe(false);
      });
    });
  });
});
