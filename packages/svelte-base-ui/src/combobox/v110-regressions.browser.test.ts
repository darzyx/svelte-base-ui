import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ComboboxV110Host from './__fixtures__/ComboboxV110Host.svelte';

describe('Combobox v1.10.0 browser regressions', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('#5999: hidden input stays focusable through inputRef', () => {
    it('moves focus to the visible input when hidden input is focused via inputRef', async () => {
      let hiddenRef: HTMLInputElement | null = null;
      render(ComboboxV110Host, {
        props: {
          scenario: 'cb-hidden-input-ref',
          onInputRef: (el: HTMLInputElement | null) => {
            hiddenRef = el;
          },
        },
      });

      const visibleInput = screen.getByTestId('input');
      expect(visibleInput).not.toHaveFocus();
      expect(hiddenRef).not.toBe(null);

      hiddenRef!.focus();
      await waitFor(() => {
        expect(visibleInput).toHaveFocus();
      });
    });
  });

  describe('#6049: unnamed hidden input size', () => {
    it('grows from zero size to an on-screen 1px box when reported invalid', async () => {
      const { container } = render(ComboboxV110Host, {
        props: { scenario: 'cb-hidden-input-size' },
      });

      const input = container.querySelector<HTMLInputElement>('input[aria-hidden]')!;
      input.setCustomValidity('Invalid');
      expect(input.validity.valid).toBe(false);

      const initialRect = input.getBoundingClientRect();
      expect({
        top: initialRect.top,
        width: initialRect.width,
        height: initialRect.height,
      }).toEqual({ top: 0, width: 0, height: 0 });

      input.reportValidity();

      const invalidRect = input.getBoundingClientRect();
      expect({
        top: invalidRect.top,
        width: invalidRect.width,
        height: invalidRect.height,
      }).toEqual({ top: 0, width: 1, height: 1 });
    });
  });

  describe('#6447: ArrowDown reopens during real CSS exit transition', () => {
    it('highlights the first item when ArrowDown reopens during CSS exit transition', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      const style = document.createElement('style');
      style.textContent = `
        @keyframes cbExitTest { from { opacity: 1; } to { opacity: 0; } }
        .animation-test-popup[data-ending-style] { animation: cbExitTest 400ms linear; }
      `;
      document.head.appendChild(style);

      try {
        const user = userEvent.setup();
        render(ComboboxV110Host, {
          props: { scenario: 'cb-arrow-reopen-exit', disableFirstItem: false },
        });

        const input = screen.getByTestId('input');
        const popup = screen.getByTestId('popup');
        await user.click(input);
        await user.keyboard('{Escape}');

        await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));
        expect(input).not.toHaveAttribute('aria-activedescendant');

        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(popup).not.toHaveAttribute('data-ending-style'));

        const apple = screen.getByRole('option', { name: 'apple' });
        await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));
        expect(input).toHaveAttribute('aria-activedescendant', apple.id);
      } finally {
        style.remove();
      }
    });
  });
});
