import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { REASONS } from '../../internals/reasons.js';
import RootBrowserHost from './__fixtures__/RootBrowserHost.svelte';

const CLOSE_ANIMATION_10S = `
  @keyframes combobox-close-test {
    to { opacity: 0; }
  }
  .animation-test-popup[data-ending-style] {
    animation: combobox-close-test 10s linear;
  }
`;

const CLOSE_ANIMATION_400MS = `
  @keyframes combobox-close-test {
    to { opacity: 0; }
  }
  .animation-test-popup[data-ending-style] {
    animation: combobox-close-test 400ms linear;
  }
`;

function injectStyle(css: string): HTMLStyleElement {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return styleEl;
}

function isScrollLocked(doc: Document): boolean {
  const html = doc.documentElement;
  const body = doc.body;
  return (
    html.style.overflow === 'hidden' ||
    body.style.overflow === 'hidden' ||
    html.style.overflowY === 'hidden' ||
    body.style.overflowY === 'hidden' ||
    html.hasAttribute('data-base-ui-scroll-locked') ||
    body.hasAttribute('data-base-ui-scroll-locked') ||
    body.style.position === 'fixed'
  );
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function byTestId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.querySelector(`[data-testid="${id}"]`) as T | null;
}

function getByTestId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = byTestId<T>(id);
  if (!el) throw new Error(`Element with data-testid="${id}" not found`);
  return el;
}

function getAllOptions(): HTMLElement[] {
  return Array.from(document.querySelectorAll('[role="option"]')) as HTMLElement[];
}

function queryOption(name: string): HTMLElement | null {
  return getAllOptions().find((el) => el.textContent?.trim() === name) ?? null;
}

function getOption(name: string): HTMLElement {
  const el = queryOption(name);
  if (!el) throw new Error(`Option "${name}" not found`);
  return el;
}

async function findOption(name: string): Promise<HTMLElement> {
  let found: HTMLElement | null = null;
  await vi.waitFor(() => {
    found = queryOption(name);
    expect(found).not.toBe(null);
  });
  return found!;
}

async function findByTestId<T extends HTMLElement = HTMLElement>(id: string): Promise<T> {
  let found: T | null = null;
  await vi.waitFor(() => {
    found = byTestId<T>(id);
    expect(found).not.toBe(null);
  });
  return found!;
}

function getButton(name: string): HTMLButtonElement {
  const btn = Array.from(document.querySelectorAll('button')).find(
    (el) => el.textContent?.trim() === name,
  );
  if (!btn) throw new Error(`Button "${name}" not found`);
  return btn;
}

describe('<Combobox.Root /> (browser)', () => {
  let styleEl: HTMLStyleElement | null = null;

  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(async () => {
    cleanup();
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
    styleEl?.remove();
    styleEl = null;
    await vi.waitFor(() => {
      expect(isScrollLocked(document)).toBe(false);
    });
  });

  describe('input inside popup close animation', () => {
    it('clears a single-select query and restores the selection when reopening during the close animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'reopen-single-clear-restore' });

      const trigger = getByTestId('trigger');
      await userEvent.click(trigger);
      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.clear(input);
      await userEvent.type(input, 'banana');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(trigger);

      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(false));
      expect(getByTestId('selected-index').textContent).toBe('1');
      expect(input.value).toBe('');
      expect(queryOption('Apple')).not.toBe(null);
      const bananaItem = getOption('Banana');
      await vi.waitFor(() => expect(bananaItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() =>
        expect(input.getAttribute('aria-activedescendant')).toBe(bananaItem.id),
      );
    });

    it('preserves a typed query when input reopens single-select during the close animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'reopen-single-preserve-typed' });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'ap');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      input.value = 'apb';
      input.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'b' }),
      );

      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(false));
      expect(input.value).toBe('apb');
      expect(document.querySelector('[role="status"]')?.textContent).toContain('No matches');
      expect(getAllOptions()).toHaveLength(0);
    });
  });

  describe('selection highlight & scroll', () => {
    it('highlights and scrolls the selected item into view on first open (no items prop)', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      await render(RootBrowserHost, { scenario: 'scroll-first-open-no-items' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const selectedItem = await findOption('banana');
      await vi.waitFor(() => expect(selectedItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() =>
        expect(input.getAttribute('aria-activedescendant')).toBe(selectedItem.id),
      );
      await vi.waitFor(() => {
        expect(scrollIntoView.mock.contexts).toEqual([selectedItem]);
      });
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    });

    it('highlights and scrolls the selected item into view on mount when inline (items prop)', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      await render(RootBrowserHost, { scenario: 'scroll-inline-mount-items' });

      const input = getByTestId<HTMLInputElement>('input');
      const selectedItem = await findOption('banana');

      await vi.waitFor(() => expect(selectedItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() =>
        expect(input.getAttribute('aria-activedescendant')).toBe(selectedItem.id),
      );
      await vi.waitFor(() => {
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      });
    });

    it('does not restore the initial highlight after focus leaves an inline input (items prop)', async () => {
      await render(RootBrowserHost, { scenario: 'inline-no-restore-after-blur' });
      const input = getByTestId<HTMLInputElement>('input');
      const banana = await findOption('banana');

      await vi.waitFor(() => expect(banana.hasAttribute('data-highlighted')).toBe(true));

      await userEvent.click(input);
      await userEvent.click(getButton('Change value'));

      await vi.waitFor(() => expect(input.hasAttribute('aria-activedescendant')).toBe(false));
      expect(getOption('cherry').hasAttribute('data-highlighted')).toBe(false);
    });

    it('does not apply the initial highlight when a selection resolves after blur (items prop)', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      await render(RootBrowserHost, { scenario: 'inline-no-initial-after-blur' });
      const input = getByTestId<HTMLInputElement>('input');

      await userEvent.click(input);
      await userEvent.click(getButton('Blur target'));
      await userEvent.click(getButton('Resolve selection'));

      const selectedItem = getOption('banana');
      expect(selectedItem.hasAttribute('data-highlighted')).toBe(false);
      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not snap the highlight to a stale index while filtering an inline list (items prop)', async () => {
      await render(RootBrowserHost, { scenario: 'inline-no-stale-index-filter' });
      const input = getByTestId<HTMLInputElement>('input');
      const banana = await findOption('banana');
      await vi.waitFor(() => expect(banana.hasAttribute('data-highlighted')).toBe(true));

      await userEvent.click(input);
      await userEvent.keyboard('b');

      await vi.waitFor(() => expect(queryOption('cherry')).toBe(null));

      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
      expect(getOption('blueberry').hasAttribute('data-highlighted')).toBe(false);
    });

    it('does not transfer a stale highlight when clearing an inline list without a selection (items prop)', async () => {
      await render(RootBrowserHost, { scenario: 'inline-no-stale-clear' });
      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'b');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');

      const blueberry = getOption('blueberry');
      await vi.waitFor(() => expect(blueberry.hasAttribute('data-highlighted')).toBe(true));

      await userEvent.clear(input);

      await vi.waitFor(() => expect(input.hasAttribute('aria-activedescendant')).toBe(false));
      expect(getOption('banana').hasAttribute('data-highlighted')).toBe(false);
    });

    it('waits for a controlled query clear to commit before restoring the selection (items prop)', async () => {
      await render(RootBrowserHost, { scenario: 'controlled-clear-waits-commit' });
      const input = getByTestId<HTMLInputElement>('input');
      const banana = await findOption('banana');

      await userEvent.click(getButton('Clear highlight'));
      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
      expect(banana.hasAttribute('data-highlighted')).toBe(false);

      await userEvent.clear(input);
      expect(input.value).toBe('b');
      expect(banana.hasAttribute('data-highlighted')).toBe(false);

      await userEvent.click(getButton('Rerender'));
      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
      expect(banana.hasAttribute('data-highlighted')).toBe(false);
    });

    it('highlights the first selected item on mount and keeps the highlight when toggling in a multiple inline list (items prop)', async () => {
      await render(RootBrowserHost, { scenario: 'inline-multi-toggle' });

      const input = getByTestId<HTMLInputElement>('input');
      const date = await findOption('date');
      const apple = getOption('apple');

      await vi.waitFor(() => expect(apple.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBe(apple.id));

      await userEvent.click(date);

      await vi.waitFor(() => expect(date.getAttribute('aria-selected')).toBe('false'));
      expect(apple.hasAttribute('data-highlighted')).toBe(false);
      expect(input.getAttribute('aria-activedescendant')).not.toBe(apple.id);
    });

    it('does not highlight a non-selected item when an initial input value pre-filters the inline list (items prop)', async () => {
      await render(RootBrowserHost, { scenario: 'inline-prefiltered-selected' });

      const input = getByTestId<HTMLInputElement>('input');
      const b1 = await findOption('b1');
      await vi.waitFor(() => expect(queryOption('sel')).toBe(null));

      expect(b1.hasAttribute('data-highlighted')).toBe(false);
      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('does not replace a pointer highlight when the initial selection resolves after mount (items prop)', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      const { rerender } = await render(RootBrowserHost, {
        scenario: 'inline-pointer-after-resolve',
        items: ['apple', 'cherry'],
      });

      const input = getByTestId<HTMLInputElement>('input');
      const apple = await findOption('apple');
      // Establish a prior pointer coordinate so WebKit's first real hover emits non-zero movement.
      await userEvent.hover(input);
      await userEvent.hover(apple);

      await vi.waitFor(() => expect(apple.hasAttribute('data-highlighted')).toBe(true));

      await rerender({
        scenario: 'inline-pointer-after-resolve',
        items: ['apple', 'banana', 'cherry'],
      });
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      expect(apple.hasAttribute('data-highlighted')).toBe(true);
      expect(getOption('banana').hasAttribute('data-highlighted')).toBe(false);
      expect(input.getAttribute('aria-activedescendant')).toBe(apple.id);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not restore the initial highlight after pointer navigation is cleared (items prop)', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      const { rerender } = await render(RootBrowserHost, {
        scenario: 'inline-pointer-cleared-resolve',
        items: ['apple', 'cherry'],
      });

      const input = getByTestId<HTMLInputElement>('input');
      const apple = await findOption('apple');
      // Establish a prior pointer coordinate so WebKit's first real hover emits non-zero movement.
      await userEvent.hover(input);
      await userEvent.hover(apple);
      await vi.waitFor(() => expect(apple.hasAttribute('data-highlighted')).toBe(true));

      await userEvent.unhover(apple);
      await vi.waitFor(() => expect(apple.hasAttribute('data-highlighted')).toBe(false));

      scrollIntoView.mockClear();
      await rerender({
        scenario: 'inline-pointer-cleared-resolve',
        items: ['apple', 'banana', 'cherry'],
      });

      expect(getOption('banana').hasAttribute('data-highlighted')).toBe(false);
      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('emits the selected item index to onItemHighlighted on mount when inline and virtualized (items prop)', async () => {
      const onItemHighlighted = vi.fn();
      await render(RootBrowserHost, {
        scenario: 'inline-virtualized-mount',
        onItemHighlighted,
      });

      await vi.waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'item-30',
          expect.objectContaining({ index: 30 }),
        );
      });
    });

    it('restores the highlight and scroll to the selected item when the query is cleared', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      await render(RootBrowserHost, { scenario: 'restore-scroll-on-clear' });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');

      await userEvent.type(input, 'cherry');
      await vi.waitFor(() => expect(queryOption('banana')).toBe(null));

      scrollIntoView.mockClear();
      await userEvent.clear(input);

      const selectedItem = await findOption('banana');
      await vi.waitFor(() => expect(selectedItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() =>
        expect(input.getAttribute('aria-activedescendant')).toBe(selectedItem.id),
      );
      await vi.waitFor(() => {
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      });
    });

    it('restores the selected direct item after its registration index changes', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi
        .spyOn(HTMLElement.prototype, 'scrollIntoView')
        .mockImplementation(() => {});
      onTestFinished(() => scrollIntoView.mockRestore());

      const onItemHighlighted = vi.fn();
      await render(RootBrowserHost, {
        scenario: 'restore-direct-item-reindex',
        onItemHighlighted,
      });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'c');
      const cherry = await findOption('cherry');
      cherry.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      await vi.waitFor(() => expect(cherry.hasAttribute('data-highlighted')).toBe(true));
      await new Promise((r) => requestAnimationFrame(r));

      scrollIntoView.mockClear();
      onItemHighlighted.mockClear();
      await userEvent.clear(input);

      const banana = await findOption('banana');
      await vi.waitFor(() => expect(banana.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBe(banana.id));
      await vi.waitFor(() => expect(scrollIntoView.mock.contexts.at(-1)).toBe(banana));
      expect(scrollIntoView.mock.lastCall).toEqual([{ block: 'nearest', inline: 'nearest' }]);
      expect(onItemHighlighted.mock.lastCall?.[0]).toBe('banana');

      const positions: Record<string, number> = { apple: 0, banana: 1, cherry: 2 };
      const inconsistent = onItemHighlighted.mock.calls
        .filter(([item]) => item != null)
        .filter(([item, details]) => positions[item] !== details.index)
        .map(([item, details]) => `${item}@${details.index}`);
      expect(inconsistent).toEqual([]);
    });

    it('scrolls to programmatic highlights after the filtered list changes', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-programmatic-filtered' });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');
      const list = getByTestId('list');
      list.scrollTop = list.scrollHeight;

      await userEvent.type(input, '9');

      const firstMatch = await findOption('item-009');
      await vi.waitFor(() => expect(firstMatch.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() => expect(list.scrollTop).toBe(0));

      list.scrollTop = list.scrollHeight;
      await userEvent.clear(input);

      const selectedItem = await findOption('item-180');
      await vi.waitFor(() => expect(selectedItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() => {
        const listRect = list.getBoundingClientRect();
        const selectedRect = selectedItem.getBoundingClientRect();
        expect(selectedRect.top >= listRect.top - 1 && selectedRect.bottom <= listRect.bottom + 1).toBe(
          true,
        );
      });
    });

    it('restores the selected item through an externally virtualized list', async () => {
      const scrollToIndex = vi.fn();
      await render(RootBrowserHost, {
        scenario: 'virtualized-restore-clear',
        onScrollToIndex: scrollToIndex,
      });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');

      await userEvent.type(input, 'item-000');
      await findOption('item-000');
      scrollToIndex.mockClear();

      await userEvent.clear(input);

      await vi.waitFor(() => expect(scrollToIndex).toHaveBeenCalledWith(80));
      const selectedItem = await findOption('item-080');
      await vi.waitFor(() => expect(selectedItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() =>
        expect(input.getAttribute('aria-activedescendant')).toBe(selectedItem.id),
      );
    });

    it('scrolls the first selected item into view when clearing (input inside popup)', async ({
      onTestFinished,
    }) => {
      const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      onTestFinished(() => scrollIntoView.mockRestore());

      await render(RootBrowserHost, { scenario: 'multi-popup-scroll-clear' });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'item 0');
      await vi.waitFor(() => expect(queryOption('item 80')).toBe(null));

      scrollIntoView.mockClear();
      await userEvent.clear(input);

      const selectedItem = await findOption('item 80');
      await vi.waitFor(() => expect(selectedItem.hasAttribute('data-highlighted')).toBe(true));
      await vi.waitFor(() => expect(getByTestId('active-index').textContent).toBe('80'));
      await vi.waitFor(() => expect(scrollIntoView.mock.contexts).toEqual([selectedItem]));
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    });
  });

  describe('scroll locking', () => {
    describe('touch scroll lock', () => {
      it('applies scroll lock when a touch-opened popup covers the viewport width', async () => {
        await render(RootBrowserHost, {
          scenario: 'touch-scroll-lock',
          positionerWidth: 'calc(100vw - 10px)',
        });

        const trigger = getByTestId('trigger');
        trigger.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
        );
        trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));

        await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));
        await vi.waitFor(() => expect(isScrollLocked(trigger.ownerDocument)).toBe(true));
      });

      it('does not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
        await render(RootBrowserHost, {
          scenario: 'touch-scroll-lock',
          positionerWidth: '240px',
        });

        const trigger = getByTestId('trigger');
        trigger.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
        );
        trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));

        await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

        expect(isScrollLocked(trigger.ownerDocument)).toBe(false);
      });
    });
  });

  describe('reopening during the close animation', () => {
    it('shows every item when a controlled reopen interrupts a canceled mirrored-selection clear', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);

      await render(RootBrowserHost, { scenario: 'reopen-canceled-mirrored-clear' });

      await userEvent.click(getByTestId('open'));
      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'ap');
      await userEvent.click(await findOption('apple'));

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('open'));
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(false));

      expect(input.value).toBe('apple');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(3));
    });

    it('keeps the typed filter when items change afterwards (input outside popup)', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);

      await render(RootBrowserHost, { scenario: 'reopen-keep-filter-items-change' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'app');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('trigger'));
      await flushMicrotasks();

      expect(input.value).toBe('app');

      await userEvent.click(getByTestId('refetch'));
      await flushMicrotasks();

      expect(input.value).toBe('app');
    });

    it('keeps filtering when typing reopens the popup (input outside popup)', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);

      await render(RootBrowserHost, { scenario: 'reopen-typing-keeps-filter' });

      const input = getByTestId<HTMLInputElement>('input');
      expect(input.value).toBe('apple');

      await userEvent.click(input);
      await userEvent.keyboard('{Backspace}');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(1));

      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.keyboard('e');
      await flushMicrotasks();

      expect(input.value).toBe('apple');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(1));
    });

    it('does not re-emit a clear when closing again without typing (multiple, input outside popup)', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);
      const onInputValueChange = vi.fn();

      await render(RootBrowserHost, {
        scenario: 'reopen-multi-no-reemit-clear',
        onInputValueChange,
      });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'app');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('trigger'));
      await flushMicrotasks();

      expect(input.value).toBe('');
      onInputValueChange.mockClear();

      await userEvent.keyboard('{Escape}');
      await flushMicrotasks();

      expect(onInputValueChange).not.toHaveBeenCalled();
    });

    it('keeps a keystroke typed into an empty input when items refresh synchronously', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);

      await render(RootBrowserHost, { scenario: 'reopen-empty-keystroke-items-refresh' });

      const input = getByTestId<HTMLInputElement>('input');
      expect(input.value).toBe('apple');

      await userEvent.click(input);
      await userEvent.clear(input);
      expect(input.value).toBe('');

      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.keyboard('a');
      await flushMicrotasks();

      expect(input.value).toBe('a');
    });

    it('releases the frozen query when controlled open reopens the popup', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);
      const onInputValueChange = vi.fn();

      await render(RootBrowserHost, {
        scenario: 'reopen-controlled-releases-frozen',
        onInputValueChange,
      });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'app');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('reopen'));

      await vi.waitFor(() => expect(input.value).toBe(''));
      expect(await findOption('banana')).not.toBe(null);

      onInputValueChange.mockClear();
      await userEvent.keyboard('{Escape}');

      expect(onInputValueChange).not.toHaveBeenCalled();
    });

    it('unfreezes filtering when a controlled open ignores the close request (multiple, input outside popup)', async () => {
      await render(RootBrowserHost, { scenario: 'controlled-open-ignores-close' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'ap');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(2));

      await userEvent.keyboard('{Escape}');
      await flushMicrotasks();

      expect(input.value).toBe('');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(3));
    });

    it('opens blank when the input only mirrors the selection (single, input inside popup)', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);

      await render(RootBrowserHost, { scenario: 'reopen-mirrors-selection-blank' });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');
      await vi.waitFor(() => expect(document.activeElement).toBe(input));

      await userEvent.type(input, 'ap');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(2));

      await userEvent.click(getOption('apple'));

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('trigger'));

      const inputAfter = await findByTestId<HTMLInputElement>('input');
      await vi.waitFor(() => expect(inputAfter.value).toBe(''));
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(3));
    });

    it('keeps an input value set in the same batch as a controlled reopen (input inside popup)', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);
      const onInputValueChange = vi.fn();

      await render(RootBrowserHost, {
        scenario: 'reopen-preset-input-batch',
        onInputValueChange,
      });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');
      await vi.waitFor(() => expect(document.activeElement).toBe(input));

      await userEvent.type(input, 'ap');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(2));

      await userEvent.keyboard('{Escape}');
      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      onInputValueChange.mockClear();

      await userEvent.click(getByTestId('preset'));
      await flushMicrotasks();

      const inputAfter = await findByTestId<HTMLInputElement>('input');
      expect(inputAfter.value).toBe('banana');
      expect(onInputValueChange).not.toHaveBeenCalledWith('', 'input-clear');
    });

    it('shows every item when selection reopens the popup', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_400MS);

      await render(RootBrowserHost, { scenario: 'reopen-selection-shows-all' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'ap');
      await userEvent.click(getOption('apple'));

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('trigger'));

      expect(input.value).toBe('apple');
      await vi.waitFor(() => expect(getAllOptions()).toHaveLength(3));
    });
  });

  describe('multiple close animation', () => {
    it('clears the pending filter with the "input-clear" reason when reopening interrupts the close animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      const onInputValueChange = vi.fn((_value: string, details: any) => {
        if (details.isItemPress) {
          details.cancel();
        }
      });

      await render(RootBrowserHost, {
        scenario: 'multi-reopen-clears-pending-filter',
        onInputValueChange,
      });

      const trigger = getByTestId('trigger');
      await userEvent.click(trigger);

      const input = await findByTestId<HTMLInputElement>('input');
      await vi.waitFor(() => expect(document.activeElement).toBe(input));

      await userEvent.type(input, 'app');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      const callsBeforeReopen = onInputValueChange.mock.calls.length;
      await userEvent.click(trigger);

      await vi.waitFor(() => expect(getByTestId<HTMLInputElement>('input').value).toBe(''));

      const cleanupCall = onInputValueChange.mock.calls
        .slice(callsBeforeReopen)
        .find((call) => call[0] === '');
      expect(cleanupCall).not.toBe(undefined);
      expect(cleanupCall?.[1].reason).toBe(REASONS.inputClear);
      expect(cleanupCall?.[1].isItemPress).toBe(undefined);
      expect(cleanupCall?.[1].event.type).toBe('base-ui');
    });

    it('releases the frozen query when reopening during the close animation with the input outside the popup', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'multi-reopen-outside-releases-frozen' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'app');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(getByTestId('trigger'));

      await vi.waitFor(() => expect(input.value).toBe(''));
      expect(await findOption('banana')).not.toBe(null);
    });

    it('keeps filtered popup content stable while closing with input inside popup', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'multi-popup-stable-closing' });

      const trigger = getByTestId('trigger');
      await userEvent.click(trigger);

      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'zz');

      await vi.waitFor(() => {
        expect(document.querySelector('[role="status"]')?.textContent?.trim()).toBe('No matches');
      });
      expect(queryOption('apple')).toBe(null);

      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      expect(document.querySelector('[role="status"]')?.textContent?.trim()).toBe('No matches');
      expect(queryOption('apple')).toBe(null);

      popup.getAnimations().forEach((animation) => animation.finish());
      await vi.waitFor(() => expect(byTestId('popup')).toBe(null));

      await userEvent.click(trigger);

      const reopenedInput = await findByTestId<HTMLInputElement>('input');
      expect(reopenedInput.value).toBe('');
      expect(queryOption('apple')).not.toBe(null);
    });

    it('keeps filtered popup content stable when input changes during the close animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'multi-popup-stable-input-change-closing' });

      await userEvent.click(getByTestId('trigger'));
      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'ap');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      input.value = '';
      input.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }),
      );
      await flushMicrotasks();

      expect(queryOption('apple')).not.toBe(null);
      expect(queryOption('apricot')).not.toBe(null);
      expect(queryOption('banana')).toBe(null);
    });

    it('clears the deferred popup input when reopening during close animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'multi-popup-clears-deferred-reopen' });

      const trigger = getByTestId('trigger');
      await userEvent.click(trigger);

      const input = await findByTestId<HTMLInputElement>('input');
      await userEvent.type(input, 'zz');

      await vi.waitFor(() => {
        expect(document.querySelector('[role="status"]')?.textContent?.trim()).toBe('No matches');
      });

      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      await userEvent.click(trigger);

      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(false));

      expect(getByTestId<HTMLInputElement>('input').value).toBe('');
      expect(queryOption('apple')).not.toBe(null);
      expect(queryOption('banana')).not.toBe(null);
    });

    it('does not emit another clear when controlled input is already empty on interrupted close', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);
      const onInputValueChange = vi.fn();

      await render(RootBrowserHost, {
        scenario: 'multi-popup-controlled-already-empty',
        onInputValueChange,
      });

      const trigger = getByTestId('trigger');
      await userEvent.click(trigger);
      await userEvent.type(await findByTestId<HTMLInputElement>('input'), 'zz');
      await userEvent.keyboard('{Escape}');

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));
      expect(getByTestId<HTMLInputElement>('input').value).toBe('');

      const callsBeforeReopen = onInputValueChange.mock.calls.length;

      await userEvent.click(trigger);

      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(false));
      expect(getByTestId<HTMLInputElement>('input').value).toBe('');
      expect(onInputValueChange).toHaveBeenCalledTimes(callsBeforeReopen);
    });
  });

  describe('scroll reset on query change', () => {
    it('resets the list scroll position to the top when the query changes', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-on-query' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const list = document.querySelector('[role="listbox"]') as HTMLElement;
      list.scrollTop = 40;
      expect(list.scrollTop).toBeGreaterThan(0);

      await userEvent.type(input, 'b');

      await vi.waitFor(() => expect(list.scrollTop).toBe(0));
    });

    it('resets manually filtered children without deferring the reset until hover', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-manual-children' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const list = document.querySelector('[role="listbox"]') as HTMLElement;
      list.scrollTop = 40;
      expect(list.scrollTop).toBeGreaterThan(0);

      await userEvent.type(input, 'b');

      await vi.waitFor(() => expect(list.scrollTop).toBe(0));

      list.scrollTop = 40;
      const visibleOption = getOption('beta-5');
      visibleOption.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, movementX: 1, movementY: 1 }),
      );
      await vi.waitFor(() => expect(visibleOption.hasAttribute('data-highlighted')).toBe(true));
      expect(list.scrollTop).toBe(40);
    });

    it('resets the scroll position of a scrollable wrapper around the list', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-wrapper' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const viewport = getByTestId('viewport');
      viewport.scrollTop = 40;
      expect(viewport.scrollTop).toBeGreaterThan(0);

      await userEvent.type(input, 'item-1');

      await vi.waitFor(() => expect(viewport.scrollTop).toBe(0));
    });

    it('skips clipping ancestors when finding the scroll container', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-skip-clip' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const viewport = getByTestId('viewport');
      viewport.scrollTop = 40;
      expect(viewport.scrollTop).toBeGreaterThan(0);

      await userEvent.type(input, 'item-1');

      await vi.waitFor(() => expect(viewport.scrollTop).toBe(0));
    });

    it('keeps the auto-highlighted first item in view after the query changes', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-autoHighlight' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const list = document.querySelector('[role="listbox"]') as HTMLElement;
      list.scrollTop = 40;

      await userEvent.type(input, 'item-1');

      await vi.waitFor(() => expect(list.scrollTop).toBe(0));
    });

    it('resets the scroll container when filtering reorders retained items', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-reorder' });

      const input = getByTestId<HTMLInputElement>('input');
      await userEvent.click(input);

      const list = document.querySelector('[role="listbox"]') as HTMLElement;
      list.scrollTop = 40;
      expect(list.scrollTop).toBeGreaterThan(0);

      await userEvent.type(input, 'x');

      await vi.waitFor(() => expect(getAllOptions()[0]?.textContent?.trim()).toBe('item-9'));
      await vi.waitFor(() => expect(list.scrollTop).toBe(0));
    });

    it('resets only the nearest scrollable wrapper when composed in a scrollable dialog', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-reset-inline-dialog' });

      const input = getByTestId<HTMLInputElement>('input');
      const dialog = getByTestId('dialog');
      const viewport = getByTestId('viewport');

      await userEvent.click(input);
      dialog.scrollTop = 150;
      viewport.scrollTop = 40;
      const dialogScrollTop = dialog.scrollTop;
      expect(dialog.scrollTop).toBeGreaterThan(0);
      expect(viewport.scrollTop).toBeGreaterThan(0);

      input.value = 'item-1';
      input.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'item-1' }),
      );

      await vi.waitFor(() => expect(viewport.scrollTop).toBe(0));
      expect(dialog.scrollTop).toBe(dialogScrollTop);
    });

    it('does not reset a surrounding dialog', async () => {
      await render(RootBrowserHost, { scenario: 'scroll-no-reset-surrounding-dialog' });

      const input = getByTestId<HTMLInputElement>('input');
      const dialog = getByTestId('dialog');

      await userEvent.click(input);
      dialog.scrollTop = dialog.scrollHeight;
      const dialogScrollTop = dialog.scrollTop;
      expect(dialogScrollTop).toBeGreaterThan(0);

      await userEvent.keyboard('item-1');

      expect(dialog.scrollTop).toBe(dialogScrollTop);
    });
  });

  describe('async controlled close & deferred close', () => {
    it('discards the request when a controlled close is interrupted', async () => {
      let popupEl: HTMLElement | null = null;
      const { rerender } = await render(RootBrowserHost, {
        scenario: 'async-controlled-close-interrupted',
        items: [],
        open: true,
        onCapturePopupRef: (el: HTMLElement | null) => {
          popupEl = el;
        },
      });

      const input = document.querySelector('[role="combobox"]') as HTMLInputElement;
      await userEvent.type(input, '32');
      const animation = popupEl!.animate({ opacity: [1, 0] }, { duration: 10000 });

      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      try {
        await rerender({
          scenario: 'async-controlled-close-interrupted',
          open: false,
          items: ['32'],
          onCapturePopupRef: (el: HTMLElement | null) => {
            popupEl = el;
          },
        });
        await rerender({
          scenario: 'async-controlled-close-interrupted',
          open: true,
          items: ['32'],
          onCapturePopupRef: (el: HTMLElement | null) => {
            popupEl = el;
          },
        });
        expect(input.value).toBe('32');
        expect(getOption('32').hasAttribute('data-highlighted')).toBe(false);
      } finally {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
        animation.cancel();
      }
    });

    it('keeps filtered content stable when a controlled close is deferred', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(CLOSE_ANIMATION_10S);

      await render(RootBrowserHost, { scenario: 'deferred-controlled-close-stable' });

      await userEvent.type(getByTestId<HTMLInputElement>('input'), 'ap');
      await userEvent.click(getOption('Apple'));

      const popup = getByTestId('popup');
      await vi.waitFor(() => expect(popup.hasAttribute('data-ending-style')).toBe(true));

      expect(getByTestId<HTMLInputElement>('input').value).toBe('Apple');
      expect(queryOption('Apple')).not.toBe(null);
      expect(queryOption('Apricot')).not.toBe(null);
    });
  });

  describe('Form external form attribute', () => {
    it('submits to an external form when `form` is provided', async () => {
      const submitSpy = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        return formData.get('country');
      });

      const items = [
        { code: 'US', label: 'United States' },
        { code: 'CA', label: 'Canada' },
      ];

      await render(RootBrowserHost, {
        scenario: 'external-form-single',
        items,
        onSubmit: submitSpy,
      });

      getButton('Submit').click();

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value).toBe('US');
    });

    it('submits multiple values to an external form when `form` is provided', async () => {
      const submitSpy = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget as HTMLFormElement);
        return formData.getAll('countries');
      });

      const items = [
        { code: 'US', label: 'United States' },
        { code: 'CA', label: 'Canada' },
        { code: 'AU', label: 'Australia' },
      ];

      await render(RootBrowserHost, {
        scenario: 'external-form-multiple',
        items,
        onSubmit: submitSpy,
      });

      getButton('Submit').click();

      expect(submitSpy.mock.calls.length).toBe(1);
      expect(submitSpy.mock.results.at(-1)?.value).toEqual(['US', 'AU']);
    });
  });
});
