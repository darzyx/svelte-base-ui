import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { platform } from '../../utils/platform/index.js';
import type { SelectFilterProviderChangeEventDetails } from '../index.js';
import SelectFilterHost from '../__fixtures__/SelectFilterHost.svelte';

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  cleanup();
});

function fireScreenReaderMouseDown(element: Element) {
  fireEvent.pointerDown(element, {
    pointerType: 'mouse',
    width: 1,
    height: 1,
    pressure: 0,
    detail: 0,
  });
  fireEvent.mouseDown(element, { detail: 0 });
}

function fireScreenReaderPress(element: Element) {
  fireScreenReaderMouseDown(element);
  fireEvent.mouseUp(element, { detail: 0 });
  fireEvent.click(element, { detail: 0 });
}

function slowExitAnimation() {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
  const style = document.createElement('style');
  style.textContent =
    '@keyframes select-filter-exit{to{opacity:0}}' +
    '[role="dialog"][data-ending-style]{animation:select-filter-exit 10s linear}';
  document.head.appendChild(style);
  onTestFinished(() => style.remove());
}

describe('<Select.FilterProvider /> browser', () => {
  describe('screen reader press', () => {
    it('opens the popup, focuses the input, and highlights the first option', async () => {
      render(SelectFilterHost, { scenario: 'screen-reader-press' });

      fireScreenReaderPress(screen.getByTestId('trigger'));

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name: 'Australia' }).id,
        );
      });
    });

    it('does not highlight an option after an ordinary mouse press', async () => {
      render(SelectFilterHost, { scenario: 'screen-reader-press' });
      const trigger = screen.getByTestId('trigger');

      fireEvent.pointerDown(trigger, {
        pointerType: 'mouse',
        width: 1,
        height: 1,
        pressure: 0.5,
        detail: 1,
      });
      fireEvent.mouseDown(trigger, { detail: 1 });
      fireEvent.mouseUp(trigger, { detail: 1 });
      fireEvent.click(trigger, { detail: 1 });

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('selects an unhighlighted option pressed from the screen reader cursor', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, {
        scenario: 'screen-reader-press',
        root: { onValueChange },
      });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const option = screen.getByRole('option', { name: 'France' });
      expect(option).not.toHaveAttribute('data-highlighted');

      fireEvent.click(option, { detail: 0 });

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]![0]).toBe('fr');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
    });

    it('focuses the input when a screen reader touch press opens', async () => {
      render(SelectFilterHost, { scenario: 'screen-reader-press' });
      const trigger = screen.getByTestId('trigger');
      trigger.focus();

      fireEvent.pointerDown(trigger, {
        pointerType: 'touch',
        width: 0.333,
        height: 0.333,
        pressure: 0,
      });
      fireEvent.mouseDown(trigger, { detail: 1 });
      fireEvent.pointerUp(trigger, {
        pointerType: 'touch',
        width: 0.333,
        height: 0.333,
        pressure: 0,
      });
      fireEvent.mouseUp(trigger, { detail: 1 });
      fireEvent.click(trigger, { detail: 1 });

      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
    });
  });

  describe('layout and scroll', () => {
    it('ignores alignItemWithTrigger', async () => {
      const container = document.createElement('div');
      container.style.paddingTop = '100px';
      document.body.appendChild(container);
      onTestFinished(() => container.remove());

      render(SelectFilterHost, {
        target: container,
        props: {
          root: { defaultOpen: true, defaultValue: 'fr' },
          positioner: { alignItemWithTrigger: true },
        },
      });

      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-side', 'bottom');
      });
    });

    it('scrolls the selected option into view on open', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'scroll-into-view' });
      await user.click(screen.getByTestId('trigger'));

      const selected = await screen.findByRole('option', { name: 'Country 50' });
      const list = screen.getByTestId('list');
      await waitFor(() => {
        expect(list.scrollTop).toBeGreaterThan(0);
      });
      const listRect = list.getBoundingClientRect();
      const selectedRect = selected.getBoundingClientRect();
      expect(selectedRect.top).toBeGreaterThanOrEqual(listRect.top);
      expect(selectedRect.bottom).toBeLessThanOrEqual(listRect.bottom);
    });

    it('hides the down arrow once the filtered list no longer scrolls', async () => {
      const user = userEvent.setup();
      render(SelectFilterHost, { scenario: 'scroll-arrows-hide' });

      const input = screen.getByRole('searchbox', { name: 'Filter' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.getByTestId('down')).toHaveAttribute('data-visible');
      });

      await user.keyboard('jap');
      await waitFor(() => {
        expect(screen.queryByTestId('down')).toBe(null);
      });
    });
  });

  describe('exit animations', () => {
    it('opens at the selected option when reopened during the exit animation', async () => {
      slowExitAnimation();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'de' } });
      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('ja');

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toHaveAttribute('data-ending-style');
      });
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toHaveAttribute('data-open');
      });
      expect(input).toHaveValue('');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Germany' })).toHaveAttribute('data-highlighted');
      });
    });

    it('does not highlight the selected option during the exit after the query was cleared', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      const style = document.createElement('style');
      style.textContent =
        '[role="dialog"]{transition:opacity 120ms}[role="dialog"][data-ending-style]{opacity:0}';
      document.head.appendChild(style);
      onTestFinished(() => style.remove());

      const user = userEvent.setup();
      render(SelectFilterHost, { root: { defaultValue: 'de' } });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('a[Backspace]');
      expect(input).toHaveValue('');
      expect(screen.getByRole('option', { name: 'Germany' })).not.toHaveAttribute(
        'data-highlighted',
      );

      const highlightedWhileClosing: string[] = [];
      const observer = new MutationObserver(() => {
        const option = document.querySelector('[role="option"][data-highlighted]');
        if (option) {
          highlightedWhileClosing.push(option.textContent ?? '');
        }
      });
      observer.observe(document.body, { subtree: true, attributes: true, childList: true });
      onTestFinished(() => observer.disconnect());

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      expect(highlightedWhileClosing).toEqual([]);
    });

    it('does not select a matching item when typing in the input while it animates out', async () => {
      slowExitAnimation();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, { root: { onValueChange } });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toHaveAttribute('data-ending-style');
      });
      if (platform.engine.webkit) {
        // FloatingFocusManager intentionally blurs inputs inside closing popups on WebKit
        // to avoid Safari's scroll-to-bottom jump on unmount.
        expect(input).not.toHaveFocus();
        input.focus();
      } else {
        expect(input).toHaveFocus();
      }

      await user.keyboard('j');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it.each(['ArrowDown', 'ArrowUp', 'Enter', 'End'])(
      'ignores %s in the input while the popup animates out',
      async (key) => {
        slowExitAnimation();
        const onOpenChange = vi.fn();
        const onAlphaClick = vi.fn();
        const user = userEvent.setup();
        render(SelectFilterHost, { root: { onOpenChange }, onAlphaClick });
        const trigger = screen.getByTestId('trigger');
        trigger.focus();
        await user.keyboard('[ArrowDown]');
        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input).toHaveFocus();
          expect(input).toHaveAttribute('aria-activedescendant');
        });
        await user.keyboard('[Escape]');
        await waitFor(() => {
          expect(screen.getByRole('dialog')).toHaveAttribute('data-ending-style');
        });
        const activeItemId = input.getAttribute('aria-activedescendant');

        await user.keyboard(`[${key}]`);

        expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
        expect(onAlphaClick).not.toHaveBeenCalled();
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(input.getAttribute('aria-activedescendant')).toBe(activeItemId);
      },
    );

    it.each([
      { name: 'an empty query', query: '', matches: 4 },
      { name: 'a query', query: 'au', matches: 1 },
    ])(
      'ignores text typed in the input while animating out with $name',
      async ({ query, matches }) => {
        slowExitAnimation();
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        render(SelectFilterHost, { provider: { defaultValue: query, onValueChange } });
        const trigger = screen.getByTestId('trigger');
        trigger.focus();
        await user.keyboard('[ArrowDown]');
        const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
        await waitFor(() => {
          expect(input).toHaveFocus();
        });
        await user.keyboard('[Escape]');
        await waitFor(() => {
          expect(screen.getByRole('dialog')).toHaveAttribute('data-ending-style');
        });
        expect(input).toHaveValue(query);
        expect(screen.getAllByRole('option')).toHaveLength(matches);
        const changesBefore = onValueChange.mock.calls.map(([v, d]) => [v, d.reason]);

        await user.keyboard('m');

        expect(onValueChange.mock.calls.map(([v, d]) => [v, d.reason])).toEqual(changesBefore);
        expect(input).toHaveValue(query);
        expect(screen.getAllByRole('option')).toHaveLength(matches);
      },
    );

    it('keeps externally filtered options while the popup animates out', async () => {
      slowExitAnimation();
      const onQueryChange = vi.fn();
      const user = userEvent.setup();
      render(SelectFilterHost, {
        scenario: 'external-filter-exit',
        provider: {
          onValueChange(nextQuery: string, details: SelectFilterProviderChangeEventDetails) {
            onQueryChange(nextQuery, details.reason);
          },
        },
      });
      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByRole('searchbox', { name: 'Filter countries' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      await user.keyboard('jp');
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Japan']);

      await user.keyboard('[Escape]');
      const popup = screen.getByRole('dialog');
      await waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Japan']);
      expect(onQueryChange).not.toHaveBeenCalledWith('', 'popup-close');

      popup.getAnimations().forEach((animation) => animation.finish());
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      expect(onQueryChange).toHaveBeenLastCalledWith('', 'popup-close');
    });
  });
});
