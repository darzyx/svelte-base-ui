import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import MenuFilterBatchCHost from '../__fixtures__/MenuFilterBatchCHost.svelte';

function isHiddenFromAssistiveTechnology(element: Element) {
  return element.closest('[aria-hidden="true"], [inert]') !== null;
}

describe('<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> (scoping browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('leaving a plain submenu while it animates out', () => {
    it.each(['ArrowLeft', 'Escape'])(
      'highlights the trigger as soon as %s closes the submenu',
      async (key) => {
        globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
        render(MenuFilterBatchCHost, { scenario: 'scoping-plain-submenu-exiting' });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
        await waitFor(() => {
          expect(screen.getByRole('menuitem', { name: 'Email' })).toHaveFocus();
        });

        await userEvent.keyboard(`{${key}}`);

        expect(screen.getByTestId('submenu')).toHaveAttribute('data-ending-style');
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveAttribute('data-highlighted');
        expect(input).not.toHaveAttribute('data-highlighted');
      },
    );

    it('keeps focus off the input while an item press closes the whole menu', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      render(MenuFilterBatchCHost, { scenario: 'scoping-plain-submenu-exiting' });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Email' })).toHaveFocus();
      });

      await userEvent.keyboard('{Enter}');

      expect(screen.getByTestId('submenu')).toHaveAttribute('data-ending-style');
      expect(input).toBeInTheDocument();
      expect(input).not.toHaveFocus();
    });

    it('returns focus to the input as soon as the pointer closes the submenu', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      render(MenuFilterBatchCHost, { scenario: 'scoping-plain-submenu-exiting' });

      await userEvent.hover(screen.getByRole('menuitem', { name: 'Share' }), { force: true });
      const email = await screen.findByRole('menuitem', { name: 'Email' });
      await userEvent.hover(email, { force: true });
      await waitFor(() => {
        expect(email).toHaveFocus();
      });

      await userEvent.hover(screen.getByRole('menuitem', { name: 'Rename' }), { force: true });
      await waitFor(() => {
        expect(screen.getByTestId('submenu')).toHaveAttribute('data-ending-style');
      });
      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
      });
    });
  });

  it('does not trap a menu opened by touch', async () => {
    render(MenuFilterBatchCHost, { scenario: 'scoping-open-method' });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.mouseDown(trigger);

    await screen.findByTestId('popup');
    expect(isHiddenFromAssistiveTechnology(screen.getByTestId('after'))).toBe(false);
  });
});
