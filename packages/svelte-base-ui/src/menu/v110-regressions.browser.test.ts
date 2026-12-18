import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenuV110Host from './__fixtures__/MenuV110Host.svelte';

describe('Menu v1.10.0 browser regressions', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describe('#5931: focus list items before click activation', () => {
    it.each([
      { name: 'default', nativeButton: false },
      { name: 'native button', nativeButton: true },
    ])(
      'native press focuses a $name item before mouseup and click without hover focus',
      async ({ nativeButton }) => {
        let focusedAtMouseUp: Element | null = null;
        let focusedAtClick: Element | null = null;

        render(MenuV110Host, {
          props: {
            scenario: 'item-native-press',
            nativeButton,
            onMouseUpCheck: (activeEl: Element | null) => {
              focusedAtMouseUp = activeEl;
            },
            onClickCheck: (activeEl: Element | null) => {
              focusedAtClick = activeEl;
            },
          },
        });

        const input = screen.getByRole('textbox', { name: 'Start' });
        const item = screen.getByRole('menuitem', { name: 'Item' });

        await userEvent.click(input);
        expect(input).toHaveFocus();

        await userEvent.click(item);
        expect(focusedAtMouseUp).toBe(item);
        expect(focusedAtClick).toBe(item);
      },
    );

    it('keeps input focus after selecting a filterable checkbox item by drag release', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      render(MenuV110Host, { props: { scenario: 'filter-drag-release' } });

      await fireEvent.mouseDown(screen.getByRole('button', { name: 'Actions' }));

      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      const checkbox = screen.getByRole('menuitemcheckbox', { name: 'Two' });
      await waitFor(() => expect(input).toHaveFocus());

      vi.advanceTimersByTime(220);
      await fireEvent.mouseUp(checkbox);

      await waitFor(() => {
        expect(checkbox).toHaveAttribute('aria-checked', 'true');
      });
      expect(input).toHaveFocus();
    });
  });
});
