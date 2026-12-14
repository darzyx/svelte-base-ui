import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import { flushSync } from 'svelte';
import MenuFilterRootBrowserHost from '../__fixtures__/MenuFilterRootBrowserHost.svelte';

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

describe('<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> (browser)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('filtering', () => {
    it.each(['ArrowDown', 'ArrowUp'] as const)(
      'ignores %s in the input while the popup animates out',
      async (key) => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        const onOpenChange = vi.fn();
        render(MenuFilterRootBrowserHost, {
          props: { scenario: 'exit-keys', onOpenChange },
        });

        const trigger = screen.getByRole('button', { name: 'Actions' });
        trigger.focus();
        await userEvent.keyboard('{ArrowDown}');
        const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => expect(input).toHaveFocus());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => {
          expect(screen.getByRole('dialog')).toHaveAttribute('data-ending-style');
        });
        expect(input).toHaveFocus();

        await userEvent.keyboard(`{${key}}`);

        expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      },
    );

    it.each([
      { name: 'an empty query', query: '', matches: 2 },
      { name: 'a query', query: 're', matches: 1 },
    ])(
      'ignores text typed in the input while the popup animates out with $name',
      async ({ query, matches }) => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        const onValueChange = vi.fn();
        render(MenuFilterRootBrowserHost, {
          props: { scenario: 'exit-typing', defaultValue: query, onValueChange },
        });

        const trigger = screen.getByRole('button', { name: 'Actions' });
        trigger.focus();
        await userEvent.keyboard('{ArrowDown}');
        const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => expect(input).toHaveFocus());
        await waitFor(() => {
          expect(screen.getAllByRole('menuitem')).toHaveLength(matches);
        });

        await userEvent.keyboard('{Escape}');
        await waitFor(() => {
          expect(screen.getByRole('dialog')).toHaveAttribute('data-ending-style');
        });
        expect(input).toHaveFocus();
        expect(input).toHaveValue(query);

        const changesBeforeTyping = onValueChange.mock.calls.map(([value, details]) => [
          value,
          details.reason,
        ]);

        await userEvent.keyboard('n');

        expect(onValueChange.mock.calls.map(([value, details]) => [value, details.reason])).toEqual(
          changesBeforeTyping,
        );
        expect(input).toHaveValue(query);
        expect(screen.getAllByRole('menuitem')).toHaveLength(matches);
      },
    );

    it('does not highlight the first item while closing from the trigger with a pointer', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'pointer-close' },
      });

      const trigger = screen.getByRole('button', { name: 'Actions' });
      await userEvent.click(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      const item = screen.getByRole('menuitem', { name: 'Rename' });
      expect(item).not.toHaveAttribute('data-highlighted');

      // Pressing the trigger can move focus before its close handler runs in Safari.
      trigger.focus();
      expect(item).not.toHaveAttribute('data-highlighted');
      await userEvent.click(trigger);

      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
      });
      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(item).not.toHaveAttribute('data-highlighted');

      await waitSingleFrame();
      await waitSingleFrame();
      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(item).not.toHaveAttribute('data-highlighted');
    });

    it('keeps submenu filtering updated during the exit transition', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      const view = render(MenuFilterRootBrowserHost, {
        props: {
          scenario: 'submenu-exit-update',
          submenuOpen: true,
          submenuItems: ['Apple', 'Banana'],
        },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter fruit' });
      await userEvent.click(input);
      await userEvent.type(input, 'ap');
      await waitFor(() => {
        expect(input).toHaveValue('ap');
      });

      flushSync(() => {
        view.rerender({
          scenario: 'submenu-exit-update',
          submenuOpen: false,
          submenuItems: ['Apple', 'Banana'],
        });
      });

      const popup = screen.getByTestId('popup');
      await waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });
      expect(input).toHaveValue('ap');

      flushSync(() => {
        view.rerender({
          scenario: 'submenu-exit-update',
          submenuOpen: false,
          submenuItems: ['Apple', 'Banana', 'Apricot'],
        });
      });

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Apricot' })).toBeVisible();
      });
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);

      popup.getAnimations().forEach((animation) => animation.finish());
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });

      await userEvent.click(screen.getByRole('menuitem', { name: 'Fruit' }));
      expect(await screen.findByRole('searchbox', { name: 'Filter fruit' })).toHaveValue('');
      expect(await screen.findByRole('menuitem', { name: 'Banana' })).toBeVisible();
    });

    it('focuses the input when a filterable submenu opens with the keyboard', async () => {
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'filterable-submenu' },
      });
      const parentMenu = screen.getByRole('menu');
      await waitFor(() => {
        expect(parentMenu).toHaveFocus();
      });

      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');

      const input = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).not.toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Documents' }).id,
      );

      const item = screen.getByText('Documents');
      await userEvent.hover(item);
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', item.id);
        expect(input).toHaveAttribute('data-highlighted');
      });

      await userEvent.hover(input);
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
        expect(input).toHaveAttribute('data-highlighted');
      });

      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('data-highlighted');
      });

      await userEvent.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
        expect(input).toHaveAttribute('data-highlighted');
      });
    });

    it('moves focus into the submenu input once the pointer enters it', async () => {
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'nested-filter-submenu' },
      });

      const parentInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(parentInput).toHaveFocus();
      });
      await userEvent.keyboard('{ArrowDown}');
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await userEvent.hover(submenuTrigger);

      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      expect(parentInput).toHaveFocus();

      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });
      expect(submenuInput).toHaveAttribute('data-highlighted');
      expect(submenuInput).not.toHaveAttribute('aria-activedescendant');
      expect(parentInput).toHaveAttribute('aria-activedescendant', submenuTrigger.id);
    });
  });

  describe('hover-opened submenu ownership', () => {
    async function openAndHoverTrigger() {
      await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
      await screen.findByRole('searchbox', { name: 'Filter actions' });
      await userEvent.hover(screen.getByRole('menuitem', { name: 'Share' }));
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter sharing options' });
      fireEvent.mouseMove(submenuInput);
      return submenuInput;
    }

    it('closes when the pointer sweeps off the trigger', async () => {
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'hover-menu' },
      });
      await openAndHoverTrigger();

      await userEvent.hover(screen.getByRole('menuitem', { name: 'Rename' }), { force: true });

      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter sharing options' })).toBe(null);
      });
    });

    it('closes when the pointer leaves the submenu popup', async () => {
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'hover-menu' },
      });
      await openAndHoverTrigger();

      await userEvent.hover(await screen.findByRole('menuitem', { name: 'Email' }));
      await userEvent.hover(screen.getByRole('menuitem', { name: 'Duplicate' }));

      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter sharing options' })).toBe(null);
      });
    });

    it('closes and resets after a query was typed into the hover-opened submenu', async () => {
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'hover-menu' },
      });
      const submenuInput = await openAndHoverTrigger();

      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });
      fireEvent.input(submenuInput, { target: { value: 'em' } });
      await waitFor(() => {
        expect(submenuInput).toHaveValue('em');
      });

      await userEvent.hover(screen.getByRole('menuitem', { name: 'Rename' }), { force: true });

      await waitFor(() => {
        expect(screen.queryByRole('searchbox', { name: 'Filter sharing options' })).toBe(null);
      });

      await userEvent.hover(screen.getByRole('menuitem', { name: 'Share' }));
      const reopenedInput = await screen.findByRole('searchbox', {
        name: 'Filter sharing options',
      });
      await waitFor(() => {
        expect(reopenedInput).toHaveValue('');
      });
    });
  });

  describe('focus ownership inside the popup', () => {
    it('returns focus to the parent input when a mouse enters the trigger after a tap', async () => {
      render(MenuFilterRootBrowserHost, {
        props: { scenario: 'tap-then-mouse' },
      });

      const rootInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await userEvent.hover(submenuTrigger);
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitSingleFrame();

      submenuInput.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }),
      );
      submenuInput.focus();
      expect(submenuInput).toHaveFocus();

      // A mouse entering fires `pointerover` and `mouseover` before any `pointermove`.
      fireEvent.pointerOver(submenuTrigger, { pointerType: 'mouse' });
      fireEvent.mouseOver(submenuTrigger);

      expect(rootInput).toHaveFocus();
    });
  });
});
